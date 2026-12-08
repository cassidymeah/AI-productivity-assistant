import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { CalendarCheck, Copy, Lightbulb, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, GeneratingState, PageHeader, Panel } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { generateSchedule } from "@/lib/ai.functions";
import { PRIORITIES, type Priority, type Schedule, type ScheduleBlock } from "@/lib/ai-schemas";
import { copyText, fieldClass, labelClass } from "@/lib/tool-helpers";

const DESC =
  "Enter tasks, deadlines, priorities and durations, and let AI build a realistic daily or weekly schedule you can edit.";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "AI Task Planner · AI Workplace Productivity Assistant" },
      { name: "description", content: DESC },
      { property: "og:title", content: "AI Task Planner" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlannerPage,
});

type Task = { id: number; title: string; deadline: string; priority: Priority; duration: string };

const PRIORITY_STYLE: Record<ScheduleBlock["priority"], string> = {
  High: "bg-primary text-primary-foreground",
  Medium: "bg-blush text-accent-foreground",
  Low: "bg-muted text-muted-foreground",
  Break: "border border-dashed border-input text-muted-foreground",
};

function scheduleToText(s: Schedule): string {
  return s.days
    .map((d) => `${d.label}\n${d.blocks.map((b) => `${b.start}–${b.end}  ${b.title}${b.note ? ` (${b.note})` : ""}`).join("\n")}`)
    .join("\n\n");
}

function PlannerPage() {
  const { log } = useActivity();
  const [nextId, setNextId] = useState(2);
  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, title: "", deadline: "", priority: "Medium", duration: "60" },
  ]);
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  const [workStart, setWorkStart] = useState("09:00");
  const [workEnd, setWorkEnd] = useState("17:30");
  const [adjustment, setAdjustment] = useState("");
  const [schedule, setSchedule] = useState<Schedule | null>(null);

  const run = useServerFn(generateSchedule);
  const mutation = useMutation({
    mutationFn: run,
    onSuccess: (res, vars) => {
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSchedule(res.data);
      const n = vars.data.tasks.length;
      log({
        tool: "planner",
        title: `${vars.data.mode === "daily" ? "Daily" : "Weekly"} schedule created`,
        detail: `${n} ${n === 1 ? "task" : "tasks"} prioritised`,
        tasks: n,
      });
    },
    onError: () => toast.error("Something went wrong while generating. Please try again."),
  });

  const updateTask = (id: number, patch: Partial<Task>) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const generate = () => {
    const valid = tasks.filter((t) => t.title.trim());
    if (valid.length === 0) {
      toast.error("Add at least one task with a name.");
      return;
    }
    mutation.mutate({
      data: {
        mode,
        today: new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        workStart,
        workEnd,
        adjustment: adjustment.trim(),
        tasks: valid.map((t) => ({
          title: t.title.trim(),
          deadline: t.deadline,
          priority: t.priority,
          durationMinutes: Math.min(2400, Math.max(5, Math.round(Number(t.duration) || 30))),
        })),
      },
    });
  };

  const updateBlock = (di: number, bi: number, patch: Partial<ScheduleBlock>) =>
    setSchedule((s) =>
      s
        ? {
            ...s,
            days: s.days.map((d, i) =>
              i === di ? { ...d, blocks: d.blocks.map((b, j) => (j === bi ? { ...b, ...patch } : b)) } : d,
            ),
          }
        : s,
    );
  const removeBlock = (di: number, bi: number) =>
    setSchedule((s) =>
      s
        ? { ...s, days: s.days.map((d, i) => (i === di ? { ...d, blocks: d.blocks.filter((_, j) => j !== bi) } : d)) }
        : s,
    );

  return (
    <>
      <PageHeader
        eyebrow="AI Task Planner"
        title="Plan your time, beautifully"
        description="Add what's on your plate. The AI weighs urgency against importance and builds a schedule you can actually keep."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Panel>
          <h2 className="text-lg font-semibold text-foreground">Your tasks</h2>
          <ul className="mt-4 space-y-3">
            {tasks.map((t, idx) => (
              <li key={t.id} className="rounded-2xl border border-border bg-muted/50 p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <input
                    aria-label={`Task ${idx + 1} name`}
                    className={fieldClass}
                    placeholder="e.g. Prepare quarterly report"
                    value={t.title}
                    onChange={(e) => updateTask(t.id, { title: e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label={`Remove task ${idx + 1}`}
                    disabled={tasks.length === 1}
                    onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                    className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-muted-foreground transition-colors hover:bg-accent hover:text-primary disabled:opacity-30"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <label className="col-span-2 sm:col-span-1">
                    <span className={labelClass}>Deadline</span>
                    <input
                      type="date"
                      className={fieldClass}
                      value={t.deadline}
                      onChange={(e) => updateTask(t.id, { deadline: e.target.value })}
                    />
                  </label>
                  <label>
                    <span className={labelClass}>Priority</span>
                    <select
                      className={fieldClass}
                      value={t.priority}
                      onChange={(e) => updateTask(t.id, { priority: e.target.value as Priority })}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className={labelClass}>Minutes</span>
                    <input
                      type="number"
                      min={5}
                      step={5}
                      className={fieldClass}
                      value={t.duration}
                      onChange={(e) => updateTask(t.id, { duration: e.target.value })}
                    />
                  </label>
                </div>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            className="mt-3"
            onClick={() => {
              setTasks((prev) => [...prev, { id: nextId, title: "", deadline: "", priority: "Medium", duration: "60" }]);
              setNextId((n) => n + 1);
            }}
          >
            <Plus /> Add task
          </Button>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <span className={labelClass}>Plan for</span>
              <div className="grid grid-cols-2 rounded-2xl bg-muted p-1" role="group" aria-label="Plan type">
                {(["daily", "weekly"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={`rounded-xl py-2 text-sm font-medium capitalize transition-colors ${mode === m ? "bg-card text-primary shadow-soft" : "text-muted-foreground"}`}
                  >
                    {m === "daily" ? "Day" : "Week"}
                  </button>
                ))}
              </div>
            </div>
            <label>
              <span className={labelClass}>Start work</span>
              <input type="time" className={fieldClass} value={workStart} onChange={(e) => setWorkStart(e.target.value)} />
            </label>
            <label>
              <span className={labelClass}>Finish work</span>
              <input type="time" className={fieldClass} value={workEnd} onChange={(e) => setWorkEnd(e.target.value)} />
            </label>
          </div>

          <Button type="button" size="lg" className="mt-6 w-full" disabled={mutation.isPending} onClick={generate}>
            <Sparkles /> {mutation.isPending ? "Generating…" : "Generate schedule"}
          </Button>
        </Panel>

        <Panel>
          {mutation.isPending ? (
            <GeneratingState label="Prioritising your tasks and building your schedule…" />
          ) : !schedule ? (
            <EmptyState
              icon={<CalendarCheck className="size-5" />}
              title="Your schedule will appear here"
              text="Add your tasks on the left and generate a plan. You can edit every block afterwards."
            />
          ) : (
            <div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <h2 className="text-lg font-semibold text-foreground">Your schedule</h2>
                <Button variant="outline" size="sm" onClick={() => copyText(scheduleToText(schedule), "Schedule copied")}>
                  <Copy /> Copy
                </Button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{schedule.overview}</p>

              <div className="mt-5 space-y-6">
                {schedule.days.map((day, di) => (
                  <div key={di}>
                    <h3 className="mb-2 font-display text-base font-semibold text-foreground">{day.label}</h3>
                    <ul className="space-y-2">
                      {day.blocks.map((b, bi) => (
                        <li key={bi} className="rounded-2xl border border-border bg-background/70 p-3">
                          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                            <div className="flex items-center gap-1 text-xs font-semibold text-primary">
                              <input
                                aria-label="Start time"
                                className="w-12 rounded-lg bg-accent px-1 py-1 text-center focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
                                value={b.start}
                                onChange={(e) => updateBlock(di, bi, { start: e.target.value })}
                              />
                              <span>–</span>
                              <input
                                aria-label="End time"
                                className="w-12 rounded-lg bg-accent px-1 py-1 text-center focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50"
                                value={b.end}
                                onChange={(e) => updateBlock(di, bi, { end: e.target.value })}
                              />
                            </div>
                            <input
                              aria-label="Block title"
                              className="min-w-0 rounded-lg bg-transparent px-2 py-1 text-sm font-medium text-foreground focus-visible:bg-accent focus-visible:outline-hidden"
                              value={b.title}
                              onChange={(e) => updateBlock(di, bi, { title: e.target.value })}
                            />
                            <div className="flex shrink-0 items-center gap-1">
                              <span className={`hidden rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:inline ${PRIORITY_STYLE[b.priority]}`}>
                                {b.priority}
                              </span>
                              <button
                                type="button"
                                aria-label={`Remove ${b.title}`}
                                onClick={() => removeBlock(di, bi)}
                                className="flex size-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-primary"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </div>
                          {b.note && <p className="mt-1 pl-1 text-xs text-muted-foreground">{b.note}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {schedule.tips.length > 0 && (
                <div className="mt-6 rounded-2xl bg-gradient-blush p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Lightbulb className="size-4 text-primary" /> Tips for this plan
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {schedule.tips.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 border-t border-border pt-5">
                <label>
                  <span className={labelClass}>Want changes? Tell the AI what to adjust</span>
                  <textarea
                    rows={2}
                    className={fieldClass}
                    placeholder="e.g. Keep mornings for deep work and finish by 4pm on Friday"
                    value={adjustment}
                    onChange={(e) => setAdjustment(e.target.value)}
                  />
                </label>
                <Button type="button" variant="secondary" className="mt-3" onClick={generate}>
                  <RefreshCw /> {adjustment.trim() ? "Adjust schedule" : "Regenerate schedule"}
                </Button>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
