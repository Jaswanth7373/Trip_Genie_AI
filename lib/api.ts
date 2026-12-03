import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { clientKey, rateLimit } from "@/lib/rateLimit";

export const fail = (message: string, status = 400, extra?: object) => NextResponse.json({ error: message, ...extra }, { status });
export function guard(req: Request): NextResponse | null {
  return rateLimit(clientKey(req)) ? null : fail("Too many requests. Please wait a minute and try again.", 429);
}
export function handleError(e: unknown) {
  if (e instanceof ZodError) return fail("Invalid input", 400, { issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  if (e instanceof SyntaxError) return fail("Malformed JSON body", 400);
  console.error(e);
  return fail((e as Error).message || "Something went wrong", 500);
}
