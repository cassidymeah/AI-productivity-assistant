import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type ToolId = "planner" | "research" | "email";
export type Activity = { id: number; tool: ToolId; title: string; detail: string; at: number };
export type Stats = { tasksPlanned: number; schedules: number; summaries: number; emails: number };

type Ctx = {
  activities: Activity[];
  stats: Stats;
  log: (entry: { tool: ToolId; title: string; detail: string; tasks?: number; emails?: number }) => void;
};

const ActivityContext = createContext<Ctx | null>(null);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [stats, setStats] = useState<Stats>({ tasksPlanned: 0, schedules: 0, summaries: 0, emails: 0 });

  const log = useCallback<Ctx["log"]>((entry) => {
    setActivities((prev) =>
      [
        { id: (prev[0]?.id ?? 0) + 1, tool: entry.tool, title: entry.title, detail: entry.detail, at: Date.now() },
        ...prev,
      ].slice(0, 30),
    );
    setStats((s) => ({
      tasksPlanned: s.tasksPlanned + (entry.tasks ?? 0),
      schedules: s.schedules + (entry.tool === "planner" ? 1 : 0),
      summaries: s.summaries + (entry.tool === "research" ? 1 : 0),
      emails: s.emails + (entry.emails ?? 0),
    }));
  }, []);

  const value = useMemo(() => ({ activities, stats, log }), [activities, stats, log]);
  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivity(): Ctx {
  const ctx = useContext(ActivityContext);
  if (!ctx) throw new Error("useActivity must be used inside ActivityProvider");
  return ctx;
}
