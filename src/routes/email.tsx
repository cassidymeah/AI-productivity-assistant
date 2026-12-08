import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Copy, Mail, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, GeneratingState, PageHeader, Panel } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { generateEmail } from "@/lib/ai.functions";
import { TONES, type EmailDraft, type Tone } from "@/lib/ai-schemas";
import { copyText, fieldClass, labelClass } from "@/lib/tool-helpers";

const DESC =
  "Enter the recipient, subject, purpose and key information, and get a complete professional email in formal, friendly and persuasive tones.";

export const Route = createFileRoute("/email")({
  head: () => ({
    meta: [
      { title: "Smart Email Generator · AI Workplace Productivity Assistant" },
      { name: "description", content: DESC },
      { property: "og:title", content: "Smart Email Generator" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EmailPage,
});

type Drafts = Partial<Record<Tone, { subject: string; body: string }>>;

function EmailPage() {
  const { log } = useActivity();
  const [form, setForm] = useState({ recipient: "", subject: "", purpose: "", keyInfo: "", sender: "" });
  const [tone, setTone] = useState<Tone>("Formal");
  const [drafts, setDrafts] = useState<Drafts>({});
  const [pendingTones, setPendingTones] = useState<Tone[]>([]);

  const run = useServerFn(generateEmail);
  const mutation = useMutation({
    mutationFn: run,
    onSuccess: (res, vars) => {
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setDrafts((prev) => {
        const next: Drafts = { ...prev };
        for (const d of res.data as EmailDraft[]) next[d.tone] = { subject: d.subject, body: d.body };
        return next;
      });
      log({
        tool: "email",
        title: `Email to ${vars.data.recipient}`,
        detail: `${vars.data.tones.join(", ")} · ${vars.data.subject}`,
        emails: res.data.length,
      });
    },
    onError: () => toast.error("Something went wrong while generating. Please try again."),
    onSettled: () => setPendingTones([]),
  });

  const generate = (tones: Tone[]) => {
    if (!form.recipient.trim() || !form.subject.trim() || !form.purpose.trim()) {
      toast.error("Please fill in the recipient, subject and purpose.");
      return;
    }
    setPendingTones(tones);
    mutation.mutate({
      data: {
        recipient: form.recipient.trim(),
        subject: form.subject.trim(),
        purpose: form.purpose.trim(),
        keyInfo: form.keyInfo.trim(),
        sender: form.sender.trim(),
        tones,
      },
    });
  };

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const current = drafts[tone];
  const hasAny = Object.keys(drafts).length > 0;
  const busyHere = mutation.isPending && pendingTones.includes(tone);
  const updateCurrent = (patch: Partial<{ subject: string; body: string }>) =>
    setDrafts((prev) => {
      const cur = prev[tone];
      return cur ? { ...prev, [tone]: { ...cur, ...patch } } : prev;
    });

  return (
    <>
      <PageHeader
        eyebrow="Smart Email Generator"
        title="Say it well, every time"
        description="Tell the AI who you're writing to and why. You'll get a complete email in three tones, ready to refine and send."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
        <Panel className="self-start">
          <div className="space-y-4">
            <label className="block">
              <span className={labelClass}>Recipient</span>
              <input className={fieldClass} placeholder="e.g. Sarah Naidoo, Head of Marketing" value={form.recipient} onChange={set("recipient")} />
            </label>
            <label className="block">
              <span className={labelClass}>Subject</span>
              <input className={fieldClass} placeholder="e.g. Proposal for Q1 campaign" value={form.subject} onChange={set("subject")} />
            </label>
            <label className="block">
              <span className={labelClass}>Purpose</span>
              <input className={fieldClass} placeholder="e.g. Request approval for the campaign budget" value={form.purpose} onChange={set("purpose")} />
            </label>
            <label className="block">
              <span className={labelClass}>Key information</span>
              <textarea rows={5} className={fieldClass} placeholder="Dates, figures, context and anything that must be included…" value={form.keyInfo} onChange={set("keyInfo")} />
            </label>
            <label className="block">
              <span className={labelClass}>Your name (optional)</span>
              <input className={fieldClass} placeholder="Used for the sign-off" value={form.sender} onChange={set("sender")} />
            </label>
          </div>
          <Button type="button" size="lg" className="mt-6 w-full" disabled={mutation.isPending} onClick={() => generate([...TONES])}>
            <Sparkles /> {mutation.isPending ? "Writing…" : "Generate emails"}
          </Button>
        </Panel>

        <Panel>
          <div className="grid grid-cols-3 rounded-2xl bg-muted p-1" role="tablist" aria-label="Tone">
            {TONES.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tone === t}
                onClick={() => setTone(t)}
                className={`rounded-xl py-2 text-sm font-medium transition-colors ${tone === t ? "bg-card text-primary shadow-soft" : "text-muted-foreground"}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-5">
            {busyHere ? (
              <GeneratingState label={`Writing your ${tone.toLowerCase()} email…`} />
            ) : !current ? (
              <EmptyState
                icon={<Mail className="size-5" />}
                title={hasAny ? `No ${tone.toLowerCase()} version yet` : "Your emails will appear here"}
                text="Fill in the details and generate. Switch between Formal, Friendly and Persuasive to compare."
              />
            ) : (
              <div className="space-y-4">
                <label className="block">
                  <span className={labelClass}>Subject line</span>
                  <input className={`${fieldClass} font-medium`} value={current.subject} onChange={(e) => updateCurrent({ subject: e.target.value })} />
                </label>
                <label className="block">
                  <span className={labelClass}>Email</span>
                  <textarea
                    rows={16}
                    className={`${fieldClass} leading-relaxed`}
                    value={current.body}
                    onChange={(e) => updateCurrent({ body: e.target.value })}
                  />
                </label>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="outline" disabled={mutation.isPending} onClick={() => generate([tone])}>
                    <RefreshCw /> Regenerate {tone.toLowerCase()}
                  </Button>
                  <Button onClick={() => copyText(`Subject: ${current.subject}\n\n${current.body}`, "Email copied")}>
                    <Copy /> Copy email
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
