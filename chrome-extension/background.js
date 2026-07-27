/**
 * MailPilot AI - Background Service Worker
 *
 * Centralizes all communication with the FastAPI backend. The content
 * script (running inside Gmail) sends messages here instead of calling
 * `fetch` directly, so:
 *   - The backend base URL is read from chrome.storage in one place.
 *   - Errors are normalized into a consistent shape before reaching the UI.
 *   - We keep a single source of truth for API contracts.
 */

const DEFAULT_API_BASE_URL = "http://localhost:8000";
const DEFAULT_SETTINGS = {
  apiBaseUrl: DEFAULT_API_BASE_URL,
  defaultTone: "professional",
  defaultLength: "medium",
};

// ------------------------------------------------------------------
// Settings helpers
// ------------------------------------------------------------------

async function getSettings() {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

// Ensure defaults exist on first install
chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.sync.get(null);
  await chrome.storage.sync.set({ ...DEFAULT_SETTINGS, ...current });
});

// ------------------------------------------------------------------
// API call helper
// ------------------------------------------------------------------

/**
 * Calls a MailPilot backend endpoint and returns a normalized result.
 * Never throws - always resolves with { ok, data } or { ok: false, error }.
 */
async function callBackend(path, body) {
  const settings = await getSettings();
  const url = `${settings.apiBaseUrl.replace(/\/$/, "")}${path}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    let payload;
    try {
      payload = await response.json();
    } catch {
      return {
        ok: false,
        error: "Received an unreadable response from the server.",
      };
    }

    if (!response.ok) {
      // FastAPI error envelope: { error: true, message, status_code }
      // or Pydantic validation errors: { detail: [...] }
      const message =
        payload.message ||
        (Array.isArray(payload.detail)
          ? payload.detail.map((d) => d.msg).join(", ")
          : "Something went wrong. Please try again.");
      return { ok: false, error: message, statusCode: response.status };
    }

    return { ok: true, data: payload };
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      return { ok: false, error: "Request timed out. Check your connection and try again." };
    }
    return {
      ok: false,
      error:
        "Could not reach MailPilot AI backend. Make sure it's running and the extension's API URL is correct.",
    };
  }
}

// ------------------------------------------------------------------
// Message router
// ------------------------------------------------------------------

const ENDPOINTS = {
  GENERATE_REPLY: "/api/generate-reply",
  IMPROVE: "/api/improve",
  SUMMARIZE: "/api/summarize",
  EXPLAIN: "/api/explain",
  TRANSLATE: "/api/translate",
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "GET_SETTINGS") {
    getSettings().then((settings) => sendResponse({ ok: true, data: settings }));
    return true; // keep the message channel open for the async response
  }

  const endpoint = ENDPOINTS[message?.type];
  if (endpoint) {
    callBackend(endpoint, message.payload).then(sendResponse);
    return true; // async response
  }

  return false;
});
