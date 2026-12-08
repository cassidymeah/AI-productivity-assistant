import { createServerFn } from "@tanstack/react-start";
import {
  emailInputSchema,
  researchInputSchema,
  scheduleInputSchema,
  type AiResult,
  type EmailInput,
  type ResearchInput,
  type ScheduleInput,
  type EmailDraft,
  type Research,
  type Schedule,
} from "./ai-schemas";
import { describeAiError, fetchPageText, runJson } from "./ai.server";

const str = { type: "string" };
const strList = { type: "array", items: str };

export const generateSchedule = createServerFn({ method: "POST" })
  .inputValidator((d: ScheduleInput) => scheduleInputSchema.parse(d))
  .handler(async ({ data }): Promise<AiResult<Schedule>> => {
    const taskLines = data.tasks
      .map(
        (t, i) =>
          `${i + 1}. ${t.title} | deadline: ${t.deadline || "none"} | priority: ${t.priority} | estimated: ${t.durationMinutes} min`,
      )
      .join("\n");
    return runJson<Schedule>({
      name: "schedule",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["overview", "days", "tips"],
        properties: {
          overview: str,
          days: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["label", "blocks"],
              properties: {
                label: str,
                blocks: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["start", "end", "title", "priority", "note"],
                    properties: {
                      start: str,
                      end: str,
                      title: str,
                      priority: { type: "string", enum: ["High", "Medium", "Low", "Break"] },
                      note: str,
                    },
                  },
                },
              },
            },
          },
          tips: strList,
        },
      },
      instructions: [
        "You are an expert workplace productivity planner. Build a realistic, humane schedule from the user's tasks.",
        "Prioritise by urgency (nearest deadline) and importance (stated priority) together; explain the ordering briefly in each block's note.",
        "Keep within the working hours. Use 24-hour HH:MM times. Never overlap blocks. Split tasks longer than 90 minutes into focused sessions and add short breaks plus a lunch break (priority 'Break').",
        "For a daily plan return exactly one day labelled like 'Tuesday 8 December'. For a weekly plan return working days starting today, labelled like 'Mon 14 Dec', and spread work so deadlines are met with buffer.",
        "If the tasks cannot all fit, schedule the most critical first and say what was deferred in the overview.",
        "overview: 2-3 sentences. tips: 2-4 short, specific tips for this workload. Use the task titles as given.",
      ].join(" "),
      input: [
        `Plan type: ${data.mode}`,
        `Today: ${data.today}`,
        `Working hours: ${data.workStart} to ${data.workEnd}`,
        `Tasks:\n${taskLines}`,
        data.adjustment ? `Adjustments requested by the user: ${data.adjustment}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    });
  });

export const generateResearch = createServerFn({ method: "POST" })
  .inputValidator((d: ResearchInput) => researchInputSchema.parse(d))
  .handler(async ({ data }): Promise<AiResult<Research>> => {
    let source: string;
    try {
      if (data.kind === "url") {
        const text = await fetchPageText(data.content);
        source = `Summarise the web page at ${data.content.trim()}. Page text:\n\n${text}`;
      } else if (data.kind === "article") {
        source = `Summarise this article:\n\n${data.content.slice(0, 40_000)}`;
      } else {
        source = `Research topic: ${data.content}`;
      }
    } catch (error) {
      return { ok: false, error: describeAiError(error) };
    }
    return runJson<Research>({
      name: "research",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["title", "summary", "keyFindings", "insights", "recommendations"],
        properties: {
          title: str,
          summary: str,
          keyFindings: strList,
          insights: strList,
          recommendations: strList,
        },
      },
      instructions: [
        "You are a senior research analyst writing for a busy professional.",
        "When given an article or page text, base everything strictly on that text and do not invent facts. When given only a topic, draw on well-established knowledge and flag uncertainty or fast-changing facts plainly.",
        "title: a concise title. summary: a detailed, intelligent summary of 2-3 paragraphs separated by blank lines.",
        "keyFindings: 4-7 specific findings with concrete details. insights: 3-5 deeper implications or patterns that go beyond restating findings. recommendations: 3-5 practical, actionable next steps for the workplace.",
        "Each bullet is one or two full sentences with no leading dash or numbering.",
      ].join(" "),
      input: data.focus ? `${source}\n\nFocus especially on: ${data.focus}` : source,
    });
  });

export const generateEmail = createServerFn({ method: "POST" })
  .inputValidator((d: EmailInput) => emailInputSchema.parse(d))
  .handler(async ({ data }): Promise<AiResult<EmailDraft[]>> => {
    const result = await runJson<{ emails: EmailDraft[] }>({
      name: "emails",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["emails"],
        properties: {
          emails: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["tone", "subject", "body"],
              properties: {
                tone: { type: "string", enum: data.tones },
                subject: str,
                body: str,
              },
            },
          },
        },
      },
      instructions: [
        "You are an expert business communicator. Write complete, ready-to-send emails.",
        "Write exactly one email for each requested tone, in the order requested.",
        "Formal: polished, respectful, precise. Friendly: warm, personable, conversational yet professional. Persuasive: confident, benefit-led, with a clear call to action.",
        "Each email has a greeting addressed to the recipient, a clear body covering every piece of key information, a concrete next step and a sign-off. Use the sender name in the sign-off if given, otherwise '[Your name]'.",
        "subject: refine the user's subject to suit the tone. body: plain text with blank lines between paragraphs, no markdown. Never invent facts, dates or figures not provided.",
      ].join(" "),
      input: [
        `Recipient: ${data.recipient}`,
        `Subject: ${data.subject}`,
        `Purpose: ${data.purpose}`,
        `Key information: ${data.keyInfo || "none provided"}`,
        `Sender name: ${data.sender || "not given"}`,
        `Tones requested: ${data.tones.join(", ")}`,
      ].join("\n"),
    });
    if (!result.ok) return result;
    return { ok: true, data: result.data.emails };
  });
