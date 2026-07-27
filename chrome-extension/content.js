/**
 * MailPilot AI - Gmail Content Script
 *
 * Responsibilities:
 *  1. Watch Gmail's DOM for reply/compose boxes appearing (Gmail is a
 *     single-page app, so we use a MutationObserver rather than relying
 *     on page loads).
 *  2. Inject a MailPilot toolbar (AI Reply, Improve, Summarize, Explain,
 *     Translate + tone/length selectors) next to Gmail's own Send button.
 *  3. Extract the email context (sender, subject, body, thread) from the
 *     surrounding DOM.
 *  4. Send that context to the background service worker, and insert the
 *     AI's response back into Gmail's contenteditable compose box.
 *
 * NOTE ON SELECTORS: Gmail does not expose a public DOM API and its class
 * names are minified/obfuscated and can change over time. The selectors
 * below target Gmail's current structure (mid-2020s) and include several
 * fallbacks. If Gmail ships a redesign, these selectors are the first
 * place to update - see README.md "Debugging Guide".
 */

(function mailPilotInit() {
  const PROCESSED_ATTR = "data-mailpilot-processed";
  const TOOLBAR_CLASS = "mailpilot-toolbar";

  // Per-compose-box UI state (tone/length/last reply), keyed by a WeakMap
  // so it's automatically garbage collected when Gmail removes the node.
  const composeState = new WeakMap();

  // --------------------------------------------------------------
  // DOM discovery helpers
  // --------------------------------------------------------------

  /** Finds all currently-open compose/reply editor boxes (contenteditable message bodies). */
  function findComposeBoxes() {
    // Gmail marks the editable message body with role="textbox" and
    // aria-label starting with "Message Body"
    return Array.from(
      document.querySelectorAll('div[aria-label][role="textbox"][g_editable="true"]')
    ).filter((el) => (el.getAttribute("aria-label") || "").toLowerCase().includes("message body"));
  }

  /** Given a compose box, finds the toolbar row containing Gmail's Send button. */
  function findSendButtonRow(composeBox) {
    // Walk up until we find a container that has Gmail's Send button
    let node = composeBox.closest("form") || composeBox.closest('div[role="dialog"]') || composeBox.parentElement;
    for (let i = 0; i < 8 && node; i++) {
      const sendBtn = node.querySelector('div[role="button"][data-tooltip^="Send"]');
      if (sendBtn) {
        return { row: sendBtn.parentElement, sendBtn };
      }
      node = node.parentElement;
    }
    return { row: null, sendBtn: null };
  }

  /** Extracts sender, subject, and body of the email being replied to (best-effort). */
  function extractEmailContext(composeBox) {
    const container =
      composeBox.closest(".adn.ads") || // single message container
      composeBox.closest(".nH") ||
      document;

    // Subject: Gmail shows it in an <h2 class="hP"> at the top of the thread
    const subjectEl = document.querySelector("h2.hP");
    const subject = subjectEl ? subjectEl.textContent.trim() : "";

    // Find the most recent message block (the one being replied to)
    const messageBlocks = Array.from(document.querySelectorAll(".adn.ads"));
    const lastMessage = messageBlocks[messageBlocks.length - 1];

    let sender = "";
    let body = "";
    const thread = [];

    messageBlocks.forEach((block, idx) => {
      const senderEl = block.querySelector(".gD");
      const bodyEl = block.querySelector(".a3s");
      const text = bodyEl ? bodyEl.innerText.trim() : "";
      const who = senderEl ? senderEl.getAttribute("email") || senderEl.textContent.trim() : "";

      if (block === lastMessage) {
        sender = who;
        body = text;
      } else if (text) {
        thread.push(`${who}: ${text}`);
      }
    });

    // Fallback: if no thread containers found (e.g. brand-new compose, not a reply)
    if (!body) {
      body = "";
    }

    return { sender, subject, body, thread: thread.length ? thread : null };
  }

  /** Inserts text into Gmail's contenteditable compose box, replacing existing content. */
  function insertIntoComposeBox(composeBox, text) {
    composeBox.focus();
    // Gmail's editor is contenteditable; setting innerText and dispatching
    // an input event keeps Gmail's internal state (autosave, send button state) in sync.
    composeBox.innerHTML = "";
    const lines = text.split("\n");
    lines.forEach((line, i) => {
      composeBox.appendChild(document.createTextNode(line));
      if (i < lines.length - 1) composeBox.appendChild(document.createElement("br"));
    });
    composeBox.dispatchEvent(new InputEvent("input", { bubbles: true }));
  }

  function getComposeText(composeBox) {
    return (composeBox.innerText || "").trim();
  }

  // --------------------------------------------------------------
  // Messaging helper (talks to background.js)
  // --------------------------------------------------------------

  function sendToBackground(type, payload) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type, payload }, (response) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        resolve(response || { ok: false, error: "No response from extension background." });
      });
    });
  }

  // --------------------------------------------------------------
  // Toolbar UI
  // --------------------------------------------------------------

  function buildToolbar(composeBox) {
    const toolbar = document.createElement("div");
    toolbar.className = TOOLBAR_CLASS;

    toolbar.innerHTML = `
      <div class="mailpilot-row">
        <select class="mailpilot-select" data-role="tone" title="Reply tone">
          <option value="professional">Professional</option>
          <option value="friendly">Friendly</option>
          <option value="formal">Formal</option>
          <option value="short">Short</option>
        </select>
        <select class="mailpilot-select" data-role="length" title="Reply length">
          <option value="short">Short</option>
          <option value="medium" selected>Medium</option>
          <option value="detailed">Detailed</option>
        </select>
        <select class="mailpilot-select" data-role="language" title="Translate to">
          <option value="">Translate...</option>
          <option value="hindi">Hindi</option>
          <option value="french">French</option>
          <option value="german">German</option>
          <option value="spanish">Spanish</option>
        </select>
      </div>
      <div class="mailpilot-row">
        <button class="mailpilot-btn mailpilot-btn-primary" data-action="generate">✨ AI Reply</button>
        <button class="mailpilot-btn" data-action="regenerate" disabled>↻ Regenerate</button>
        <button class="mailpilot-btn" data-action="improve">✨ Improve</button>
        <button class="mailpilot-btn" data-action="summarize">Summarize</button>
        <button class="mailpilot-btn" data-action="explain" disabled>Why This Reply?</button>
      </div>
      <div class="mailpilot-status" data-role="status"></div>
      <div class="mailpilot-panel" data-role="panel" hidden></div>
    `;

    wireToolbarEvents(toolbar, composeBox);
    return toolbar;
  }

  function setStatus(toolbar, text, isError = false) {
    const status = toolbar.querySelector('[data-role="status"]');
    status.textContent = text || "";
    status.classList.toggle("mailpilot-status-error", isError);
  }

  function setLoading(toolbar, isLoading) {
    toolbar.querySelectorAll("button.mailpilot-btn").forEach((btn) => {
      if (isLoading) {
        btn.dataset.wasDisabled = btn.disabled ? "1" : "0";
        btn.disabled = true;
      } else {
        btn.disabled = btn.dataset.wasDisabled === "1";
        delete btn.dataset.wasDisabled;
      }
    });
  }

  function showPanel(toolbar, html) {
    const panel = toolbar.querySelector('[data-role="panel"]');
    panel.innerHTML = html;
    panel.hidden = false;
  }

  function hidePanel(toolbar) {
    const panel = toolbar.querySelector('[data-role="panel"]');
    panel.hidden = true;
    panel.innerHTML = "";
  }

  function wireToolbarEvents(toolbar, composeBox) {
    const toneSelect = toolbar.querySelector('[data-role="tone"]');
    const lengthSelect = toolbar.querySelector('[data-role="length"]');
    const langSelect = toolbar.querySelector('[data-role="language"]');

    toolbar.querySelector('[data-action="generate"]').addEventListener("click", () =>
      handleGenerate(toolbar, composeBox, { regenerate: false })
    );
    toolbar.querySelector('[data-action="regenerate"]').addEventListener("click", () =>
      handleGenerate(toolbar, composeBox, { regenerate: true })
    );
    toolbar.querySelector('[data-action="improve"]').addEventListener("click", () =>
      handleImprove(toolbar, composeBox)
    );
    toolbar.querySelector('[data-action="summarize"]').addEventListener("click", () =>
      handleSummarize(toolbar, composeBox)
    );
    toolbar.querySelector('[data-action="explain"]').addEventListener("click", () =>
      handleExplain(toolbar, composeBox)
    );
    langSelect.addEventListener("change", () => {
      if (langSelect.value) handleTranslate(toolbar, composeBox, langSelect.value);
      langSelect.value = "";
    });

    // Load user's saved default tone/length
    sendToBackground("GET_SETTINGS").then((res) => {
      if (res.ok) {
        toneSelect.value = res.data.defaultTone || "professional";
        lengthSelect.value = res.data.defaultLength || "medium";
      }
    });
  }

  async function handleGenerate(toolbar, composeBox, { regenerate }) {
    hidePanel(toolbar);
    setStatus(toolbar, regenerate ? "Regenerating..." : "Generating reply...");
    setLoading(toolbar, true);

    const email = extractEmailContext(composeBox);
    if (!email.body) {
      setStatus(toolbar, "No email selected. Open a message thread and reply, then try again.", true);
      setLoading(toolbar, false);
      return;
    }

    const tone = toolbar.querySelector('[data-role="tone"]').value;
    const length = toolbar.querySelector('[data-role="length"]').value;

    const res = await sendToBackground("GENERATE_REPLY", { email, tone, length, regenerate });
    setLoading(toolbar, false);

    if (!res.ok) {
      setStatus(toolbar, res.error, true);
      return;
    }

    insertIntoComposeBox(composeBox, res.data.reply);
    composeState.set(composeBox, { ...composeState.get(composeBox), lastReply: res.data.reply, email });
    toolbar.querySelector('[data-action="regenerate"]').disabled = false;
    toolbar.querySelector('[data-action="explain"]').disabled = false;
    setStatus(toolbar, "Reply generated. Feel free to edit before sending.");
  }

  async function handleImprove(toolbar, composeBox) {
    hidePanel(toolbar);
    const draft = getComposeText(composeBox);
    if (!draft) {
      setStatus(toolbar, "Nothing to improve yet — write a draft first.", true);
      return;
    }

    setStatus(toolbar, "Improving your draft...");
    setLoading(toolbar, true);

    const email = extractEmailContext(composeBox);
    const res = await sendToBackground("IMPROVE", { draft, email: email.body ? email : null });
    setLoading(toolbar, false);

    if (!res.ok) {
      setStatus(toolbar, res.error, true);
      return;
    }

    insertIntoComposeBox(composeBox, res.data.improved_draft);
    setStatus(toolbar, "Draft improved.");
  }

  async function handleSummarize(toolbar, composeBox) {
    setStatus(toolbar, "Summarizing email...");
    setLoading(toolbar, true);

    const email = extractEmailContext(composeBox);
    if (!email.body) {
      setStatus(toolbar, "No email found to summarize.", true);
      setLoading(toolbar, false);
      return;
    }

    const res = await sendToBackground("SUMMARIZE", { email });
    setLoading(toolbar, false);

    if (!res.ok) {
      setStatus(toolbar, res.error, true);
      return;
    }

    setStatus(toolbar, "");
    const points = res.data.important_points.map((p) => `<li>${escapeHtml(p)}</li>`).join("");
    const actions = res.data.action_items.length
      ? res.data.action_items.map((a) => `<li>${escapeHtml(a)}</li>`).join("")
      : "<li><em>None</em></li>";

    showPanel(
      toolbar,
      `<div class="mailpilot-panel-title">Summary</div>
       <p>${escapeHtml(res.data.summary)}</p>
       <div class="mailpilot-panel-title">Key Points</div>
       <ul>${points}</ul>
       <div class="mailpilot-panel-title">Action Items</div>
       <ul>${actions}</ul>`
    );
  }

  async function handleExplain(toolbar, composeBox) {
    const state = composeState.get(composeBox);
    const reply = state?.lastReply || getComposeText(composeBox);
    const email = state?.email || extractEmailContext(composeBox);

    if (!reply) {
      setStatus(toolbar, "Generate a reply first, then ask why.", true);
      return;
    }

    setStatus(toolbar, "Analyzing...");
    setLoading(toolbar, true);

    const res = await sendToBackground("EXPLAIN", { email, reply });
    setLoading(toolbar, false);

    if (!res.ok) {
      setStatus(toolbar, res.error, true);
      return;
    }

    setStatus(toolbar, "");
    showPanel(
      toolbar,
      `<div class="mailpilot-panel-title">Detected Tone</div><p>${escapeHtml(res.data.detected_tone)}</p>
       <div class="mailpilot-panel-title">Intent</div><p>${escapeHtml(res.data.intent)}</p>
       <div class="mailpilot-panel-title">Reasoning</div><p>${escapeHtml(res.data.reasoning)}</p>
       <div class="mailpilot-panel-title">Response Strategy</div><p>${escapeHtml(res.data.response_strategy)}</p>`
    );
  }

  async function handleTranslate(toolbar, composeBox, targetLanguage) {
    const text = getComposeText(composeBox);
    if (!text) {
      setStatus(toolbar, "Nothing to translate — generate or write a reply first.", true);
      return;
    }

    setStatus(toolbar, `Translating to ${targetLanguage}...`);
    setLoading(toolbar, true);

    const res = await sendToBackground("TRANSLATE", { text, target_language: targetLanguage });
    setLoading(toolbar, false);

    if (!res.ok) {
      setStatus(toolbar, res.error, true);
      return;
    }

    insertIntoComposeBox(composeBox, res.data.translated_text);
    setStatus(toolbar, `Translated to ${targetLanguage}.`);
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // --------------------------------------------------------------
  // Injection + observation
  // --------------------------------------------------------------

  function injectToolbarIfNeeded(composeBox) {
    if (composeBox.getAttribute(PROCESSED_ATTR) === "true") return;

    const { row } = findSendButtonRow(composeBox);
    if (!row) return; // Send button not ready yet; will retry on next mutation

    composeBox.setAttribute(PROCESSED_ATTR, "true");
    const toolbar = buildToolbar(composeBox);
    row.insertAdjacentElement("afterend", toolbar);
  }

  function scanForComposeBoxes() {
    findComposeBoxes().forEach(injectToolbarIfNeeded);
  }

  const observer = new MutationObserver(() => {
    scanForComposeBoxes();
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Initial scan in case a compose box is already open on load
  scanForComposeBoxes();
})();
