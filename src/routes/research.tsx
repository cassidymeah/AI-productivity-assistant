import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Check, Copy, Pencil, RefreshCw, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, GeneratingState, PageHeader, Panel } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { generateResearch } from "@/lib/ai.functions";
import type { Research, ResearchInput } from "@/lib/ai-schemas";
import { copyText, fieldClass, labelClass } from "@/lib/tool-helpers";

const DESC =
  "Give the AI a topic, a pasted article or a web address and get a detailed summary with key findings, insights and recommendations.";

export const Route = createFileRoute("/research")({
  head: () => ({
    meta: [
      { title: "AI Research Assistant · AI Workplace Productivity Assistant" },
      { name: "description", content: DESC },
      { property: "og:title", content: "AI Research Assistant" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResearchPage,
});

const KINDS = [
  { id: "topic", label: "Topic", placeholder: "e.g. How hybrid working affects team productivity" },
  { id: "article", label: "Pasted article", placeholder: "Paste the full text of an article or report here…" },
  { id: "url", label: "Web address", placeholder: "https://example.com/article" },
] as const;

function toText(r: Research): string {
  const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
  return [
    `# ${r.title}`,
    `## Summary\n${r.summary}`,
    `## Key findings\n${list(r.keyFindings)}`,
    `## Important insights\n${list(r.insights)}`,
    `## Recommendations\n${list(r.recommendations)}`,
  ].join("\n\n");
}

/** Renders the editable text as headings, bullet lists and paragraphs. */
function Formatted({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (bullets.length === 0) return;
    const items = bullets;
    bullets = [];
    nodes.push(
      <ul key={nodes.length} className="mt-2 space-y-2">
        {items.map((b, i) => (
          <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm leading-relaxed text-foreground/85">
            <span className="mt-2 size-1.5 rounded-full bg-primary" />
            <span>{b}</span>
          </li>
        ))}
      </ul>,
    );
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (/^[-*•]\s+/.test(line)) {
      bullets.push(line.replace(/^[-*•]\s+/, ""));
      continue;
    }
    flush();
    if (line.startsWith("## "))
      nodes.push(
        <h3 key={nodes.length} className="mt-6 font-display text-base font-semibold text-primary">
          {line.slice(3)}
        </h3>,
      );
    else if (line.startsWith("# "))
      nodes.push(
        <h2 key={nodes.length} className="text-2xl font-semibold text-foreground">
          {line.slice(2)}
        </h2>,
      );
    else
      nodes.push(
        <p key={nodes.length} className="mt-2 text-sm leading-relaxed text-foreground/85">
          {line}
        </p>,
      );
  }
  flush();
  return <div>{nodes}</div>;
}

function ResearchPage() {
  const { log } = useActivity();
  const [kind, setKind] = useState<ResearchInput["kind"]>("topic");
  const [content, setContent] = useState("");
  const [focus, setFocus] = useState("");
  const [output, setOutput] = useState("");
  const [editing, setEditing] = useState(false);

  const run = useServerFn(generateResearch);
  const mutation = useMutation({
    mutationFn: run,
    onSuccess: (res) => {
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setOutput(toText(res.data));
      setEditing(false);
      log({ tool: "research", title: res.data.title, detail: `${res.data.keyFindings.length} key findings` });
    },
    onError: () => toast.error("Something went wrong while generating. Please try again."),
  });

  const generate = () => {
    if (content.trim().length < 3) {
      toast.error("Add a topic, some text or a web address first.");
      return;
    }
    mutation.mutate({ data: { kind, content: content.trim(), focus: focus.trim() } });
  };

  const active = KINDS.find((k) => k.id === kind) ?? KINDS[0];

  return (
    <>
      <PageHeader
        eyebrow="AI Research Assistant"
        title="Understand anything, faster"
        description="Share a topic, paste an article or drop in a web address. You'll get a clear summary, the findings that matter and what to do next."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
        <Panel className="self-start">
          <span className={labelClass}>What are you researching?</span>
          <div className="grid grid-cols-3 rounded-2xl bg-muted p-1" role="group" aria-label="Source type">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={kind === k.id}
                onClick={() => setKind(k.id)}
                className={`rounded-xl px-1 py-2 text-xs font-medium transition-colors sm:text-sm ${kind === k.id ? "bg-card text-primary shadow-soft" : "text-muted-foreground"}`}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="mt-4">
            {kind === "url" ? (
              <input
                aria-label="Web address"
                type="url"
                className={fieldClass}
                placeholder={active.placeholder}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            ) : (
              <textarea
                aria-label={active.label}
                rows={kind === "article" ? 12 : 4}
                className={fieldClass}
                placeholder={active.placeholder}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            )}
          </div>
          <label className="mt-4 block">
            <span className={labelClass}>Anything to focus on? (optional)</span>
            <input
              className={fieldClass}
              placeholder="e.g. Implications for small teams"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            />
          </label>
          <Button type="button" size="lg" className="mt-6 w-full" disabled={mutation.isPending} onClick={generate}>
            <Sparkles /> {mutation.isPending ? "Researching…" : "Generate summary"}
          </Button>
        </Panel>

        <Panel>
          {mutation.isPending ? (
            <GeneratingState label="Reading, analysing and organising the findings…" />
          ) : !output ? (
            <EmptyState
              icon={<Search className="size-5" />}
              title="Your research summary will appear here"
              text="You'll get a summary, key findings, insights and recommendations that you can edit and copy."
            />
          ) : (
            <div>
              <div className="mb-5 flex flex-wrap justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing((e) => !e)}>
                  {editing ? <Check /> : <Pencil />} {editing ? "Done editing" : "Edit"}
                </Button>
                <Button variant="outline" size="sm" onClick={generate}>
                  <RefreshCw /> Regenerate
                </Button>
                <Button size="sm" onClick={() => copyText(output, "Summary copied")}>
                  <Copy /> Copy
                </Button>
              </div>
              {editing ? (
                <textarea
                  aria-label="Edit summary"
                  className={`${fieldClass} min-h-[32rem] font-mono text-[13px] leading-relaxed`}
                  value={output}
                  onChange={(e) => setOutput(e.target.value)}
                />
              ) : (
                <Formatted text={output} />
              )}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
