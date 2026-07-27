import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

const endpoints = [
  { method: "POST", path: "/api/generate-reply", desc: "Generate an AI reply for an email at a given tone and length." },
  { method: "POST", path: "/api/improve", desc: "Rewrite an existing draft for grammar, clarity, and tone." },
  { method: "POST", path: "/api/summarize", desc: "Summarize an email into key points and action items." },
  { method: "POST", path: "/api/explain", desc: "Explain the tone, intent, and reasoning behind a reply." },
  { method: "POST", path: "/api/translate", desc: "Translate text into Hindi, French, German, or Spanish." },
];

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-line bg-black/30 p-4 font-mono text-xs text-fog">
      <code>{children}</code>
    </pre>
  );
}

export default function Docs() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="font-display text-3xl font-semibold text-paper">Documentation</h1>
      <p className="mt-3 text-ash">Install the extension, run the backend locally, and explore the API.</p>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-paper">1. Run the backend</h2>
        <div className="mt-3">
          <CodeBlock>{`cd backend
cp .env.example .env   # add your GEMINI_API_KEY
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000`}</CodeBlock>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-paper">2. Install the Chrome extension</h2>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-ash">
          <li>
            Open <code className="rounded bg-white/10 px-1.5 py-0.5 text-fog">chrome://extensions</code>
          </li>
          <li>Enable "Developer mode" (top right)</li>
          <li>
            Click "Load unpacked" and select the <code className="rounded bg-white/10 px-1.5 py-0.5 text-fog">chrome-extension/</code> folder
          </li>
          <li>Open Gmail, click Reply on any email, and look for the MailPilot toolbar</li>
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-paper">3. API Reference</h2>
        <div className="mt-4 flex flex-col gap-3">
          {endpoints.map((e) => (
            <Card key={e.path}>
              <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
                <span className="rounded-md bg-violet/20 px-2 py-1 font-mono text-xs font-semibold text-fog">
                  {e.method}
                </span>
                <CardTitle className="font-mono text-sm">{e.path}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-ash">{e.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-paper">Example request</h2>
        <div className="mt-3">
          <CodeBlock>{`curl -X POST http://localhost:8000/api/generate-reply \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": { "body": "Can we push tomorrow'"'"'s sync to 2pm?" },
    "tone": "friendly",
    "length": "short"
  }'`}</CodeBlock>
        </div>
      </section>
    </div>
  );
}
