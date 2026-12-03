import { NextResponse } from "next/server";
import { z } from "zod";
import { parseRequestText } from "@/lib/ai/requestParser";
import { guard, handleError } from "@/lib/api";

export async function POST(req: Request) {
  const limited = guard(req); if (limited) return limited;
  try {
    const { text } = z.object({ text: z.string().trim().min(3, "Describe your trip in a few words").max(1000) }).parse(await req.json());
    return NextResponse.json(await parseRequestText(text));
  } catch (e) { return handleError(e); }
}
