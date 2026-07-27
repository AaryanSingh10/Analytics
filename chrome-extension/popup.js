/**
 * MailPilot AI - Popup settings logic
 */

const DEFAULTS = {
  apiBaseUrl: "http://localhost:8000",
  defaultTone: "professional",
  defaultLength: "medium",
};

const apiBaseUrlEl = document.getElementById("apiBaseUrl");
const defaultToneEl = document.getElementById("defaultTone");
const defaultLengthEl = document.getElementById("defaultLength");
const saveBtn = document.getElementById("saveBtn");
const saveConfirm = document.getElementById("saveConfirm");
const connectionDot = document.getElementById("connectionDot");
const connectionText = document.getElementById("connectionText");

async function loadSettings() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  apiBaseUrlEl.value = stored.apiBaseUrl;
  defaultToneEl.value = stored.defaultTone;
  defaultLengthEl.value = stored.defaultLength;
  checkConnection(stored.apiBaseUrl);
}

async function checkConnection(baseUrl) {
  connectionDot.className = "popup-dot";
  connectionText.textContent = "Checking backend...";
  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/health`, { method: "GET" });
    if (response.ok) {
      const data = await response.json();
      connectionDot.className = "popup-dot online";
      connectionText.textContent = data.gemini_configured
        ? "Connected — Gemini configured"
        : "Connected — Gemini API key missing on server";
    } else {
      connectionDot.className = "popup-dot offline";
      connectionText.textContent = "Backend reachable but returned an error";
    }
  } catch {
    connectionDot.className = "popup-dot offline";
    connectionText.textContent = "Backend not reachable";
  }
}

saveBtn.addEventListener("click", async () => {
  const settings = {
    apiBaseUrl: apiBaseUrlEl.value.trim() || DEFAULTS.apiBaseUrl,
    defaultTone: defaultToneEl.value,
    defaultLength: defaultLengthEl.value,
  };
  await chrome.storage.sync.set(settings);

  saveConfirm.hidden = false;
  setTimeout(() => (saveConfirm.hidden = true), 1800);

  checkConnection(settings.apiBaseUrl);
});

loadSettings();
