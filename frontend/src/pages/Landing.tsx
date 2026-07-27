import { motion } from "framer-motion";
import { NavLink } from "react-router-dom";
import { HeroFlightPath } from "@/components/HeroFlightPath";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

const features = [
  {
    title: "AI Reply",
    desc: "Generates a context-aware reply from the thread, tuned to your chosen tone and length — inserted directly into Gmail's editor.",
  },
  {
    title: "Improve Draft",
    desc: "Already wrote something? MailPilot rewrites it for grammar, clarity, and professionalism without changing your intent.",
  },
  {
    title: "Summarize",
    desc: "Turns a long thread into a summary, key points, and clear action items in seconds.",
  },
  {
    title: "Why This Reply?",
    desc: "A transparency feature no other tool has — see the detected tone, intent, and reasoning behind every generated reply.",
  },
  {
    title: "Translate",
    desc: "Translate any reply into Hindi, French, German, or Spanish while preserving tone and formatting.",
  },
  {
    title: "Regenerate",
    desc: "Not quite right? One click produces a genuinely different variation — same facts, fresh phrasing.",
  },
];

const steps = [
  { label: "Open a thread", detail: "MailPilot detects the reply box the moment you click Reply in Gmail." },
  { label: "Pick a tone", detail: "Professional, friendly, formal, or short — plus reply length." },
  { label: "Generate & edit", detail: "Review the AI's draft, tweak anything, then send as usual." },
];

export default function Landing() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto flex max-w-6xl flex-col items-center gap-10 px-6 pb-16 pt-16 text-center md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-violet/10 px-4 py-1.5 text-xs font-medium text-fog"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
          Powered by Google Gemini
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="max-w-3xl font-display text-4xl font-semibold leading-tight text-paper md:text-6xl"
        >
          Your Gmail copilot for <span className="gradient-text">faster, sharper</span> replies
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="max-w-xl text-balance text-base text-ash md:text-lg"
        >
          MailPilot AI lives inside Gmail — not another inbox. Generate, improve, summarize,
          translate, and understand your email replies without ever leaving the thread.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="flex flex-wrap items-center justify-center gap-3"
        >
          <NavLink to="/playground">
            <Button size="lg">Try the Playground</Button>
          </NavLink>
          <NavLink to="/docs">
            <Button size="lg" variant="secondary">
              Install the Extension
            </Button>
          </NavLink>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mt-6 flex justify-center"
        >
          <HeroFlightPath />
        </motion.div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10 text-center">
          <h2 className="font-display text-2xl font-semibold text-paper md:text-3xl">
            Everything you need, none of the bloat
          </h2>
          <p className="mt-2 text-ash">Six focused features. No inbox to migrate to, no login required.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>{f.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-ash">{f.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="mb-10 text-center">
          <h2 className="font-display text-2xl font-semibold text-paper md:text-3xl">How it works</h2>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.label} className="glass rounded-2xl p-5">
              <div className="mb-3 font-mono text-xs text-cyan">STEP {i + 1}</div>
              <div className="font-display text-base font-semibold text-paper">{s.label}</div>
              <p className="mt-2 text-sm text-ash">{s.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-6 pb-24 text-center">
        <div className="glass rounded-3xl p-10">
          <h2 className="font-display text-2xl font-semibold text-paper md:text-3xl">
            No email to migrate. No account to create.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-ash">
            Install the extension, open Gmail, and start replying smarter today.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <NavLink to="/playground">
              <Button size="lg">Open Playground</Button>
            </NavLink>
          </div>
        </div>
      </section>
    </div>
  );
}
