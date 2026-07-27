# ✨ MailPilot AI — Gmail Copilot

An AI-powered Gmail copilot that lives inside your inbox. Generate replies, improve drafts, summarize threads, translate messages, and understand the reasoning behind every AI response — without ever leaving Gmail.

MailPilot AI is not another email client. It's a focused productivity layer on top of the inbox you already use, powered by Google Gemini.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Folder Structure](#folder-structure)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [How the Chrome Extension Works](#how-the-chrome-extension-works)
- [How AI Prompting Works](#how-ai-prompting-works)
- [Docker](#docker)
- [Testing](#testing)
- [Deployment Guide](#deployment-guide)
- [Screenshots](#screenshots)
- [Future Scope](#future-scope)
- [Common Debugging Guide](#common-debugging-guide)
- [License](#license)

---

## Overview

MailPilot AI has three parts that share one backend:

1. **Chrome Extension** — injects an AI toolbar directly into Gmail's reply box.
2. **React Playground** — a standalone web app to try every feature without installing anything or logging in.
3. **FastAPI Backend** — a stateless API that wraps Google Gemini with prompt engineering, validation, and error handling.

There's intentionally **no authentication, no database, and no user accounts** — this keeps the project lightweight, easy to run locally, and easy to demo end-to-end in minutes.

---

## Features

| Feature | What it does |
|---|---|
| ✨ **AI Reply** | Generates a context-aware reply from the email/thread, in your chosen tone and length, inserted directly into Gmail's editor. |
| **Tone Selector** | Professional, Friendly, Formal, or Short. |
| **Reply Length** | Short, Medium, or Detailed. |
| **Regenerate** | One click produces a genuinely different variation of the reply. |
| ✨ **Improve Draft** | Rewrites your existing draft for grammar, clarity, and professionalism without changing your intent. |
| **Summarize** | Turns a long email into a summary, key points, and action items. |
| **Why This Reply?** | Explains the detected tone, intent, reasoning, and response strategy behind a generated reply — a transparency feature most AI email tools don't offer. |
| **Translate** | Translates a reply into Hindi, French, German, or Spanish while preserving tone and formatting. |

---

## Architecture

```
┌─────────────────────┐        ┌──────────────────────┐
│  Chrome Extension    │        │   React Playground    │
│  (content.js runs     │        │   (Vite + React 19)    │
│   inside Gmail)        │        │                        │
└──────────┬───────────┘        └──────────┬─────────────┘
           │  chrome.runtime.sendMessage     │  fetch()
           ▼                                  │
┌─────────────────────┐                       │
│ background.js         │                       │
│ (service worker,       │                       │
│  calls backend API)     │                       │
└──────────┬───────────┘                       │
           │                                    │
           └────────────────┬───────────────────┘
                             ▼
                  ┌───────────────────────┐
                  │  FastAPI Backend        │
                  │  /api/generate-reply     │
                  │  /api/improve             │
                  │  /api/summarize           │
                  │  /api/explain              │
                  │  /api/translate             │
                  └───────────┬────────────┘
                              ▼
                  ┌───────────────────────┐
                  │  Google Gemini API      │
                  └───────────────────────┘
```

The extension and the web app are two independent clients of the **same** backend and share the same request/response contracts (defined once in `backend/app/models/schemas.py` and mirrored in `frontend/src/services/types.ts`).

---

## Folder Structure

```
mailpilot-ai/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, error handlers, health checks
│   │   ├── config.py            # Typed settings (pydantic-settings)
│   │   ├── routers/             # Thin HTTP endpoints
│   │   │   ├── reply.py         #   /generate-reply, /improve
│   │   │   └── analysis.py      #   /summarize, /explain, /translate
│   │   ├── services/            # Business logic + Gemini client
│   │   │   ├── gemini_client.py
│   │   │   ├── reply_service.py
│   │   │   └── analysis_service.py
│   │   ├── prompts/              # Prompt templates
│   │   │   ├── reply_prompts.py
│   │   │   └── analysis_prompts.py
│   │   ├── models/
│   │   │   └── schemas.py       # Pydantic request/response models
│   │   └── utils/
│   │       └── exceptions.py    # Typed error hierarchy
│   ├── tests/                    # pytest suite (Gemini is mocked)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── chrome-extension/
│   ├── manifest.json             # Manifest V3
│   ├── background.js             # Service worker — calls the backend
│   ├── content.js                # Injected into Gmail — toolbar + DOM extraction
│   ├── popup.html / popup.js / popup.css  # Extension settings UI
│   ├── styles.css                # Injected toolbar styling
│   └── icons/
│
├── frontend/
│   ├── src/
│   │   ├── components/           # Navbar, Footer, HeroFlightPath, ui/
│   │   ├── pages/                # Landing, Playground, About, Docs
│   │   ├── services/             # api.ts, types.ts
│   │   ├── utils/                # cn.ts
│   │   └── App.tsx / main.tsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env.example
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Installation

### Prerequisites
- Python 3.12+
- Node.js 20+
- A [Google Gemini API key](https://aistudio.google.com/apikey)
- Google Chrome (for the extension)

### 1. Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate   # optional but recommended
pip install -r requirements.txt
cp .env.example .env
# edit .env and set GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```

Visit `http://localhost:8000/docs` for interactive Swagger API docs, or `http://localhost:8000/health` for a readiness check.

### 2. Frontend (Playground)

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_BASE_URL defaults to http://localhost:8000
npm run dev
```

Visit `http://localhost:5173`.

### 3. Chrome Extension

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select the `chrome-extension/` folder
4. Open Gmail, click **Reply** on any email, and look for the MailPilot toolbar below Gmail's Send button
5. Click the extension icon in the toolbar to open **Settings** and confirm the backend URL is reachable (green dot = connected)

---

## Environment Variables

### `backend/.env`

| Variable | Description | Default |
|---|---|---|
| `GEMINI_API_KEY` | Your Google Gemini API key | *(required)* |
| `GEMINI_MODEL` | Gemini model to use | `gemini-2.0-flash` |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins | `http://localhost:5173,http://localhost:3000` |
| `APP_ENV` | `development` or `production` | `development` |
| `LOG_LEVEL` | Logging verbosity | `INFO` |
| `GEMINI_TIMEOUT_SECONDS` | Timeout for Gemini calls | `30` |

### `frontend/.env`

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | URL of the FastAPI backend | `http://localhost:8000` |

### Chrome Extension

The extension's backend URL, default tone, and default length are configured via the **popup settings UI** (stored in `chrome.storage.sync`) — no `.env` file needed. Its default backend URL is `http://localhost:8000`.

---

## How the Chrome Extension Works

1. **`content.js`** runs inside `mail.google.com` and uses a `MutationObserver` to watch for Gmail's reply/compose editor (`div[role="textbox"][aria-label*="Message Body"]`) appearing in the DOM — Gmail is a single-page app, so there's no page-load event to hook into.
2. When a compose box is found, MailPilot locates Gmail's own **Send** button and injects a toolbar directly beneath it.
3. When you click a MailPilot action, `content.js` extracts the sender, subject, body, and prior thread messages from the surrounding DOM (`.gD`, `.hP`, `.a3s`, `.adn.ads` — Gmail's message container classes) and sends them via `chrome.runtime.sendMessage` to **`background.js`**.
4. **`background.js`** (the Manifest V3 service worker) reads your saved settings from `chrome.storage.sync`, calls the appropriate backend endpoint, and returns a normalized `{ ok, data | error }` result.
5. `content.js` inserts the AI's response back into Gmail's `contenteditable` box and dispatches an `input` event so Gmail's own autosave/state stays in sync. **You always review and can edit before sending — MailPilot never sends on your behalf.**

> **Note on Gmail selectors:** Gmail's DOM uses minified, unstable class names that can change without notice. The selectors in `content.js` target Gmail's structure as of mid-2020s and include fallbacks. If Gmail ships a redesign and the toolbar stops appearing, see [Common Debugging Guide](#common-debugging-guide).

---

## How AI Prompting Works

All prompts live in `backend/app/prompts/` and are built dynamically per-request — never hardcoded per tone.

- **Reply generation** (`reply_prompts.py`) combines a tone instruction (e.g. "warm, friendly, conversational") with a length instruction (e.g. "50–100 words") and a shared rule block that forbids markdown, fabricated facts, and placeholder names.
- **Regeneration** raises the sampling temperature (0.7 → 0.9) and adds an explicit instruction to produce a structurally different variation, so "Regenerate" doesn't return a near-duplicate.
- **Summarize** and **Explain** (`analysis_prompts.py`) request strict JSON matching an exact schema, which `GeminiClient.generate_json()` parses defensively — stripping stray code fences and raising a typed `InvalidAIResponseError` if the shape doesn't match, rather than trusting the model blindly.
- **Translate** explicitly instructs the model not to translate names, emails, or links, and to preserve paragraph structure.

Every prompt ends with the same non-negotiable rules: no markdown, no hallucinated facts, no repeating instructions in the output, and only the email content itself, nothing else.

---

## Docker

```bash
cp .env.example .env   # set GEMINI_API_KEY at minimum
docker compose up --build
```

- Backend → `http://localhost:8000`
- Frontend → `http://localhost:3000`

The frontend Dockerfile is a multi-stage build (Node to build the static bundle, nginx to serve it) with client-side routing handled via `nginx.conf`'s `try_files` fallback to `index.html`.

---

## Testing

### Backend
```bash
cd backend
pip install -r requirements.txt
pytest -v
```
All tests mock `gemini_client` (via `tests/conftest.py`) so the suite runs without a real API key, hits every success path, every validation error (empty body, missing fields, invalid language), and the Gemini-failure → friendly-error path.

### Frontend
```bash
cd frontend
npm run build   # type-checks with tsc -b, then builds with Vite
```

### Chrome Extension
Manual testing checklist (see [Deployment Guide](#deployment-guide) → "Gmail Testing Guide" below):
- `manifest.json` validated as well-formed JSON
- `background.js`, `content.js`, `popup.js` validated with `node --check`
- Load unpacked in Chrome, open Gmail, reply to a real thread, and exercise every button

---

## Deployment Guide

### Backend → Render
1. Push this repo to GitHub.
2. In Render, create a **Web Service**, point it at `backend/`.
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL`, `ALLOWED_ORIGINS` (include your Vercel URL and your extension's `chrome-extension://<id>` origin).
6. Render provides HTTPS automatically.

### Frontend → Vercel
1. Import the repo in Vercel, set the project root to `frontend/`.
2. Framework preset: **Vite**.
3. Environment variable: `VITE_API_BASE_URL` = your Render backend URL.
4. Deploy — Vercel provides HTTPS automatically.

### Connecting the Extension to a Deployed Backend
1. Update `host_permissions` in `chrome-extension/manifest.json` to include your Render URL.
2. Open the extension popup → set **Backend API URL** to your Render URL → **Save Settings**.
3. Confirm the green "Connected" dot appears.

### GitHub Actions CI/CD (suggested)
Add `.github/workflows/ci.yml` that runs `pytest` on every push to `backend/**` and `npm run build` on every push to `frontend/**`, then optionally triggers Render/Vercel deploy hooks on `main`.

---

## Screenshots

*(Add screenshots of the Gmail toolbar, the Playground, and the extension popup here before publishing.)*

```
docs/screenshots/
├── gmail-toolbar.png
├── playground.png
└── extension-popup.png
```

---

## Future Scope

- Keyboard shortcuts for Generate/Improve inside Gmail
- Per-thread reply history (local only, no server storage)
- Custom tone presets beyond the four built-in options
- Outlook Web support using the same backend
- Streaming responses (token-by-token) instead of waiting for the full reply

---

## Common Debugging Guide

| Symptom | Likely cause | Fix |
|---|---|---|
| Toolbar doesn't appear in Gmail | Gmail changed its DOM structure | Inspect the reply box, update selectors in `content.js` (`findComposeBoxes`, `findSendButtonRow`) |
| "Could not reach MailPilot AI backend" | Backend not running or wrong URL | Check `uvicorn` is running; verify the URL in the extension popup / `frontend/.env` |
| CORS error in browser console | Backend's `ALLOWED_ORIGINS` doesn't include your frontend/extension origin | Add the origin to `backend/.env` → `ALLOWED_ORIGINS` and restart the backend |
| `503` / "AI service is temporarily unavailable" | Gemini API key missing/invalid, or Gemini is down | Check `GEMINI_API_KEY` in `backend/.env`; check `/health` endpoint's `gemini_configured` field |
| `429` rate limit error | Gemini API quota exceeded | Wait, or upgrade your Gemini API quota |
| Reply inserted with weird line breaks | Gmail's `contenteditable` quirks | Already handled in `insertIntoComposeBox` via explicit `<br>` nodes; report if still broken |
| `npm run build` fails on `@/` imports | Path alias misconfigured | Confirm `tsconfig.app.json` `paths` and `vite.config.ts` `resolve.alias` both point `@` → `src/` |

---

## License

MIT License — free to use, modify, and distribute for personal or commercial projects.
