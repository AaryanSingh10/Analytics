import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { api, ApiError } from "@/services/api";
import type { Language, ReplyLength, Tone } from "@/services/types";

const TONE_OPTIONS: { label: string; value: Tone }[] = [
  { label: "Professional", value: "professional" },
  { label: "Friendly", value: "friendly" },
  { label: "Formal", value: "formal" },
  { label: "Short", value: "short" },
];

const LENGTH_OPTIONS: { label: string; value: ReplyLength }[] = [
  { label: "Short", value: "short" },
  { label: "Medium", value: "medium" },
  { label: "Detailed", value: "detailed" },
];

const LANGUAGES: { label: string; value: Language }[] = [
  { label: "Hindi", value: "hindi" },
  { label: "French", value: "french" },
  { label: "German", value: "german" },
  { label: "Spanish", value: "spanish" },
];

type Loading = "generate" | "improve" | "summarize" | "explain" | "translate" | null;

interface SummaryResult {
  summary: string;
  important_points: string[];
  action_items: string[];
}

interface ExplainResult {
  detected_tone: string;
  intent: string;
  reasoning: string;
  response_strategy: string;
}

export default function Playground() {
  const [sender, setSender] = useState("");
  const [subject, setSubject] = useState("");
  const [emailBody, setEmailBody] = useState(
    "Hi team,\n\nCan we push tomorrow's 10am sync to 2pm? Something came up on my end.\n\nThanks,\nPriya"
  );
  const [tone, setTone] = useState<Tone>("professional");
  const [length, setLength] = useState<ReplyLength>("medium");

  const [reply, setReply] = useState("");
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [explanation, setExplanation] = useState<ExplainResult | null>(null);
  const [loading, setLoading] = useState<Loading>(null);

  function handleError(err: unknown) {
    const message = err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
    toast.error(message);
  }

  async function handleGenerate(regenerate = false) {
    if (!emailBody.trim()) {
      toast.error("Paste an email first.");
      return;
    }
    setLoading("generate");
    setExplanation(null);
    try {
      const res = await api.generateReply({
        email: { sender: sender || undefined, subject: subject || undefined, body: emailBody },
        tone,
        length,
        regenerate,
      });
      setReply(res.reply);
      toast.success(regenerate ? "Regenerated." : "Reply generated.");
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(null);
    }
  }

  async function handleImprove() {
    if (!reply.trim()) {
      toast.error("Nothing to improve yet — generate or write a reply first.");
      return;
    }
    setLoading("improve");
    try {
      const res = await api.improve({
        draft: reply,
        email: emailBody.trim() ? { sender: sender || undefined, subject: subject || undefined, body: emailBody } : null,
      });
      setReply(res.improved_draft);
      toast.success("Draft improved.");
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(null);
    }
  }

  async function handleSummarize() {
    if (!emailBody.trim()) {
      toast.error("Paste an email first.");
      return;
    }
    setLoading("summarize");
    try {
      const res = await api.summarize({
        email: { sender: sender || undefined, subject: subject || undefined, body: emailBody },
      });
      setSummary(res);
      toast.success("Summarized.");
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(null);
    }
  }

  async function handleExplain() {
    if (!reply.trim()) {
      toast.error("Generate a reply first, then ask why.");
      return;
    }
    setLoading("explain");
    try {
      const res = await api.explain({
        email: { sender: sender || undefined, subject: subject || undefined, body: emailBody },
        reply,
      });
      setExplanation(res);
      toast.success("Explained.");
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(null);
    }
  }

  async function handleTranslate(lang: Language) {
    if (!reply.trim()) {
      toast.error("Nothing to translate — generate a reply first.");
      return;
    }
    setLoading("translate");
    try {
      const res = await api.translate({ text: reply, target_language: lang });
      setReply(res.translated_text);
      toast.success(`Translated to ${lang}.`);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold text-paper">Playground</h1>
        <p className="mt-2 text-ash">
          Paste an email, choose a tone, and try every MailPilot feature — no login, no Gmail required.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Input column */}
        <Card>
          <CardHeader>
            <CardTitle>Original Email</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Sender (optional)"
                className="rounded-lg border border-line bg-white/5 px-3 py-2 text-sm text-paper placeholder:text-ash/60 focus:border-violet focus:outline-none"
              />
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (optional)"
                className="rounded-lg border border-line bg-white/5 px-3 py-2 text-sm text-paper placeholder:text-ash/60 focus:border-violet focus:outline-none"
              />
            </div>
            <textarea
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              rows={10}
              placeholder="Paste the email you want to reply to..."
              className="rounded-lg border border-line bg-white/5 px-3 py-2 font-mono text-sm text-paper placeholder:text-ash/60 focus:border-violet focus:outline-none"
            />

            <div className="mt-1 flex flex-col gap-2">
              <span className="text-xs font-medium text-ash">Tone</span>
              <SegmentedControl options={TONE_OPTIONS} value={tone} onChange={setTone} />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-ash">Length</span>
              <SegmentedControl options={LENGTH_OPTIONS} value={length} onChange={setLength} />
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              <Button onClick={() => handleGenerate(false)} disabled={loading !== null}>
                {loading === "generate" ? <Spinner /> : "✨"} Generate Reply
              </Button>
              <Button variant="secondary" onClick={handleSummarize} disabled={loading !== null}>
                {loading === "summarize" ? <Spinner /> : null} Summarize
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Output column */}
        <Card>
          <CardHeader>
            <CardTitle>AI Reply</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={10}
              placeholder="Your generated reply will appear here — fully editable."
              className="rounded-lg border border-line bg-white/5 px-3 py-2 text-sm text-paper placeholder:text-ash/60 focus:border-violet focus:outline-none"
            />

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleGenerate(true)}
                disabled={loading !== null || !reply}
              >
                {loading === "generate" ? <Spinner /> : "↻"} Regenerate
              </Button>
              <Button variant="secondary" size="sm" onClick={handleImprove} disabled={loading !== null}>
                {loading === "improve" ? <Spinner /> : "✨"} Improve
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExplain}
                disabled={loading !== null || !reply}
              >
                {loading === "explain" ? <Spinner /> : null} Why This Reply?
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <span className="text-xs font-medium text-ash">Translate:</span>
              {LANGUAGES.map((l) => (
                <Button
                  key={l.value}
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTranslate(l.value)}
                  disabled={loading !== null || !reply}
                >
                  {loading === "translate" ? <Spinner /> : null} {l.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary result */}
      {summary && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-cyan">Summary</div>
              <p className="text-sm text-ash">{summary.summary}</p>
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-cyan">Key Points</div>
              <ul className="list-inside list-disc space-y-1 text-sm text-ash">
                {summary.important_points.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-cyan">Action Items</div>
              <ul className="list-inside list-disc space-y-1 text-sm text-ash">
                {summary.action_items.length ? (
                  summary.action_items.map((a, i) => <li key={i}>{a}</li>)
                ) : (
                  <li className="italic text-ash/70">None</li>
                )}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Explain result */}
      {explanation && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Why This Reply?</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              ["Detected Tone", explanation.detected_tone],
              ["Intent", explanation.intent],
              ["Reasoning", explanation.reasoning],
              ["Response Strategy", explanation.response_strategy],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-cyan">{label}</div>
                <p className="text-sm text-ash">{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
