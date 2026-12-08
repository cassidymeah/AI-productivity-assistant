import { z } from "zod";

export const PRIORITIES = ["High", "Medium", "Low"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TONES = ["Formal", "Friendly", "Persuasive"] as const;
export type Tone = (typeof TONES)[number];

export const scheduleInputSchema = z.object({
  mode: z.enum(["daily", "weekly"]),
  today: z.string().min(1).max(80),
  workStart: z.string().min(1).max(10),
  workEnd: z.string().min(1).max(10),
  adjustment: z.string().max(1000),
  tasks: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        deadline: z.string().max(40),
        priority: z.enum(PRIORITIES),
        durationMinutes: z.number().int().min(5).max(2400),
      }),
    )
    .min(1)
    .max(40),
});
export type ScheduleInput = z.infer<typeof scheduleInputSchema>;

export type ScheduleBlock = {
  start: string;
  end: string;
  title: string;
  priority: Priority | "Break";
  note: string;
};
export type ScheduleDay = { label: string; blocks: ScheduleBlock[] };
export type Schedule = { overview: string; days: ScheduleDay[]; tips: string[] };

export const researchInputSchema = z.object({
  kind: z.enum(["topic", "article", "url"]),
  content: z.string().min(3).max(60000),
  focus: z.string().max(500),
});
export type ResearchInput = z.infer<typeof researchInputSchema>;

export type Research = {
  title: string;
  summary: string;
  keyFindings: string[];
  insights: string[];
  recommendations: string[];
};

export const emailInputSchema = z.object({
  recipient: z.string().min(1).max(200),
  subject: z.string().min(1).max(300),
  purpose: z.string().min(1).max(1000),
  keyInfo: z.string().max(4000),
  sender: z.string().max(120),
  tones: z.array(z.enum(TONES)).min(1).max(3),
});
export type EmailInput = z.infer<typeof emailInputSchema>;

export type EmailDraft = { tone: Tone; subject: string; body: string };

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };
