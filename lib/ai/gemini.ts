import type { ZodType } from "zod";

export class AiError extends Error {}
export const GeminiError = AiError;

export const isAiConfigured = () => !!process.env.GROQ_API_KEY?.trim();
export const isGeminiConfigured = isAiConfigured;

async function callOnce(system: string, prompt: string, timeoutMs: number): Promise<string> {
  const key = process.env.GROQ_API_KEY!.trim();
  const model = process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b";
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: ctl.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        temperature: 0.3,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new AiError(`Groq HTTP ${res.status}`);
    const j = await res.json();
    const text: string | undefined = j?.choices?.[0]?.message?.content;
    if (!text) throw new AiError("Empty Groq response");
    return text;
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new AiError(`Groq timed out after ${Math.round(timeoutMs / 1000)}s`);
    throw e instanceof AiError ? e : new AiError((e as Error).message);
  } finally {
    clearTimeout(timer);
  }
}

export const stripFences = (t: string) => t.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();

/** Calls Groq, parses JSON, validates with Zod. One retry on malformed JSON (never retries timeouts or 4xx errors). */
export async function callAiJson<T>(
  system: string,
  prompt: string,
  schema: ZodType<T>,
  opts: { timeoutMs?: number; retries?: number; call?: typeof callOnce } = {},
): Promise<T> {
  if (!isAiConfigured() && !opts.call) throw new AiError("No GROQ_API_KEY configured");
  const call = opts.call ?? callOnce;
  const timeout = opts.timeoutMs ?? 7000;
  let p = prompt;
  let lastErr = "";
  for (let attempt = 0; attempt <= (opts.retries ?? 1); attempt++) {
    try {
      const raw = await call(system, p, timeout);
      const parsed = schema.safeParse(JSON.parse(stripFences(raw)));
      if (parsed.success) return parsed.data;
      lastErr = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (e) {
      lastErr = (e as Error).message;
      if (e instanceof AiError && (/HTTP 4(01|03|04|29)/.test(e.message) || /timed out|fetch failed|ENOTFOUND|ECONNREFUSED/i.test(e.message))) {
        throw e;
      }
    }
    p = `${prompt}\n\nYour previous output was invalid (${lastErr}). Return ONLY valid JSON matching the schema.`;
  }
  throw new AiError(`AI output invalid after retry: ${lastErr}`);
}

export const callGeminiJson = callAiJson;
