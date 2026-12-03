import type { ZodType } from "zod";

export class GeminiError extends Error {}
export const isGeminiConfigured = () => !!process.env.GEMINI_API_KEY?.trim();

async function callOnce(system: string, prompt: string, timeoutMs: number): Promise<string> {
  const key = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", signal: ctl.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
      }),
    });
    if (!res.ok) throw new GeminiError(`Gemini HTTP ${res.status}`);
    const j = await res.json();
    const text: string | undefined = j?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new GeminiError("Empty Gemini response");
    return text;
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new GeminiError(`Gemini timed out after ${Math.round(timeoutMs / 1000)}s`);
    throw e instanceof GeminiError ? e : new GeminiError((e as Error).message);
  } finally { clearTimeout(timer); }
}

export const stripFences = (t: string) => t.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();

/** Calls Gemini, parses JSON, validates with Zod. One retry on malformed JSON (never retries timeouts or 4xx errors). */
export async function callGeminiJson<T>(system: string, prompt: string, schema: ZodType<T>, opts: { timeoutMs?: number; retries?: number; call?: typeof callOnce } = {}): Promise<T> {
  if (!isGeminiConfigured() && !opts.call) throw new GeminiError("No GEMINI_API_KEY configured");
  const call = opts.call ?? callOnce, timeout = opts.timeoutMs ?? 7000;
  let p = prompt, lastErr = "";
  for (let attempt = 0; attempt <= (opts.retries ?? 1); attempt++) {
    try {
      const raw = await call(system, p, timeout);
      const parsed = schema.safeParse(JSON.parse(stripFences(raw)));
      if (parsed.success) return parsed.data;
      lastErr = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (e) {
      lastErr = (e as Error).message;
      if (e instanceof GeminiError && (/HTTP 4(01|03|29)/.test(e.message) || /timed out|fetch failed|ENOTFOUND|ECONNREFUSED/i.test(e.message))) {
        throw e;
      }
    }
    p = `${prompt}\n\nYour previous output was invalid (${lastErr}). Return ONLY valid JSON matching the schema.`;
  }
  throw new GeminiError(`Gemini output invalid after retry: ${lastErr}`);
}
