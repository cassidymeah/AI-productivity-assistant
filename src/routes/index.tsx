import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarCheck, ListChecks, Mail, Search, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Panel } from "@/components/app-shell";
import { useActivity, type ToolId } from "@/lib/activity";

const DESC =
  "Your productivity overview, with quick access to the AI Task Planner, Research Assistant and Smart Email Generator.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · AI Workplace Productivity Assistant" },
      { name: "description", content: DESC },
      { property: "og:title", content: "AI Workplace Productivity Assistant" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TOOLS = [
  {
    id: "planner",
    to: "/planner",
    icon: CalendarCheck,
    title: "AI Task Planner",
    text: "Turn a list of tasks into a realistic daily or weekly schedule.",
    cta: "Plan my time",
  },
  {
    id: "research",
    to: "/research",
    icon: Search,
    title: "AI Research Assistant",
    text: "Summarise a topic, article or web page into findings and next steps.",
    cta: "Start researching",
  },
  {
    id: "email",
    to: "/email",
    icon: Mail,
    title: "Smart Email Generator",
    text: "Draft complete emails in a formal, friendly or persuasive tone.",
    cta: "Write an email",
  },
] as const;

const TOOL_META: Record<ToolId, { label: string; icon: typeof Mail }> = {
  planner: { label: "Task Planner", icon: CalendarCheck },
  research: { label: "Research Assistant", icon: Search },
  email: { label: "Email Generator", icon: Mail },
};

function Index() {
  const { activities, stats } = useActivity();
  // Date and greeting depend on the visitor's clock, so they are set after load.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const hour = now?.getHours() ?? 9;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const dateLabel = now
    ? now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : " ";
  const total = stats.schedules + stats.summaries + stats.emails;

  const statCards = [
    { label: "Tasks planned", value: stats.tasksPlanned, icon: ListChecks },
    { label: "Schedules created", value: stats.schedules, icon: CalendarCheck },
    { label: "Research summaries", value: stats.summaries, icon: Search },
    { label: "Emails drafted", value: stats.emails, icon: Mail },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-border bg-gradient-blush p-6 shadow-soft sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-primary-glow/25 blur-3xl" />
        <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              {dateLabel}
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-foreground sm:text-5xl">
              {greeting}. Let's make today feel lighter.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {total === 0
                ? "Your AI assistant is ready. Pick a tool below to plan your time, dig into a topic or write your next email."
                : `You've completed ${total} AI ${total === 1 ? "task" : "tasks"} this visit. Keep the momentum going.`}
            </p>
          </div>
          <Link
            to="/planner"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-primary px-6 text-sm font-semibold text-primary-foreground shadow-glow transition-opacity hover:opacity-90"
          >
            <Sparkles className="size-4" /> Plan my day
          </Link>
        </div>
      </section>

      <section aria-label="Productivity statistics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-3xl border border-border bg-card/90 p-4 shadow-soft sm:p-5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-primary">
              <Icon className="size-[18px]" />
            </span>
            <p className="mt-4 font-display text-3xl font-semibold text-foreground">{value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{label}</p>
          </div>
        ))}
      </section>

      <section aria-label="AI tools">
        <h2 className="mb-4 text-xl font-semibold text-foreground">Your AI tools</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {TOOLS.map(({ id, to, icon: Icon, title, text, cta }) => (
            <Link
              key={id}
              to={to}
              className="group flex flex-col rounded-3xl border border-border bg-card/90 p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:border-ring/60 hover:shadow-glow"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-foreground">{title}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                {cta}
                <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Panel>
        <h2 className="text-xl font-semibold text-foreground">Recent AI activity</h2>
        {activities.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
            Nothing yet. Whatever you create with the AI tools will appear here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {activities.slice(0, 8).map((a) => {
              const meta = TOOL_META[a.tool];
              const Icon = meta.icon;
              return (
                <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-primary">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{a.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {meta.label} · {a.detail}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-muted-foreground">
                    {new Date(a.at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
