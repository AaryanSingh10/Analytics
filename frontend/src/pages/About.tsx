import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

const stack = [
  { group: "Frontend", items: ["React 19", "Vite", "TypeScript", "Tailwind CSS", "Framer Motion"] },
  { group: "Backend", items: ["Python", "FastAPI", "Pydantic", "Uvicorn"] },
  { group: "Extension", items: ["Manifest V3", "Content Scripts", "Chrome Storage API", "MutationObserver"] },
  { group: "AI", items: ["Google Gemini API"] },
];

export default function About() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="font-display text-3xl font-semibold text-paper">About MailPilot AI</h1>
      <p className="mt-4 text-ash leading-relaxed">
        MailPilot AI is a focused AI copilot for Gmail — not another inbox to migrate to. It lives
        directly inside Gmail's compose window and helps you generate, improve, summarize, translate,
        and understand your email replies without breaking your workflow. This site's Playground lets
        you try every feature without installing anything.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {stack.map((s) => (
          <Card key={s.group}>
            <CardHeader>
              <CardTitle>{s.group}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-wrap gap-2">
                {s.items.map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-line bg-white/5 px-3 py-1 text-xs text-fog"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10">
        <h2 className="font-display text-xl font-semibold text-paper">Design principles</h2>
        <ul className="mt-3 list-inside list-disc space-y-2 text-ash">
          <li>No authentication, no database, no user accounts — stays lightweight and easy to demo.</li>
          <li>Every AI response is editable before it's sent; MailPilot never sends on your behalf.</li>
          <li>Clear, typed API contracts shared between the extension, the web app, and the backend.</li>
        </ul>
      </div>
    </div>
  );
}
