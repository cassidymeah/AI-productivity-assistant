import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

type JsonSchema = { [key: string]: unknown };

export class AiFailure extends Error {}

function friendly(error: unknown): string {
  if (error instanceof GatewayError) {
    console.error("AI gateway error", error.code, error.httpStatus, error.ids);
    if (error.httpStatus === 402)
      return "The AI credits for this workspace have run out. Please top up and try again.";
    if (error.httpStatus === 429)
      return "The AI is busy right now. Please wait a moment and try again.";
    return "The AI could not complete this request. Please try again.";
  }
  if (error instanceof AiFailure) return error.message;
  console.error("AI request failed", error);
  return "Something went wrong while generating. Please try again.";
}

/** Streams a structured response to its end and returns the parsed JSON. */
export async function runJson<T>(args: {
  name: string;
  schema: JsonSchema;
  instructions: string;
  input: string;
}): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: args.instructions,
      input: [{ role: "user", content: args.input }],
      reasoning: { effort: "low" },
      text: {
        format: { type: "json_schema", name: args.name, schema: args.schema, strict: true },
      },
    });
    let text = "";
    let refusal = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      else if (event.type === "response.refusal.delta") refusal += event.delta;
    }
    if (refusal) throw new AiFailure("The AI declined this request. Please rephrase and try again.");
    if (!text) throw new AiFailure("The AI returned an empty answer. Please try again.");
    return { ok: true, data: JSON.parse(text) as T };
  } catch (error) {
    return { ok: false, error: friendly(error) };
  }
}

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal"))
    return true;
  if (h.includes(":")) return true; // IPv6 literals
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return (
    a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224
  );
}

/** Fetches a public web page and returns its readable text. */
export async function fetchPageText(rawUrl: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`);
  } catch {
    throw new AiFailure("That doesn't look like a valid web address.");
  }
  if (!["http:", "https:"].includes(url.protocol) || isPrivateHost(url.hostname))
    throw new AiFailure("That web address can't be read. Please use a public page.");
  let res: Response;
  try {
    res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ResearchAssistant/1.0)", Accept: "text/html,text/plain" },
    });
  } catch {
    throw new AiFailure("That page couldn't be reached. Try pasting the article text instead.");
  }
  if (!res.ok)
    throw new AiFailure("That page couldn't be opened. Try pasting the article text instead.");
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("text/") && !type.includes("html") && !type.includes("xml"))
    throw new AiFailure("That link isn't a readable web page. Try pasting the text instead.");
  const html = (await res.text()).slice(0, 600_000);
  const text = html
    .replace(/<(script|style|noscript|svg|nav|footer|header|form)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length < 200)
    throw new AiFailure("Not enough readable text was found on that page. Try pasting the article instead.");
  return text.slice(0, 40_000);
}

export { friendly as describeAiError };
