import { NextResponse } from "next/server";
import { z } from "zod";
import { handleChat } from "@/lib/ai/assistant";
import { guard, handleError } from "@/lib/api";
import { TripSchema } from "@/lib/validation/schemas";

const Body = z.object({ trip: TripSchema, message: z.string().trim().min(1).max(500), forecast: z.array(z.object({ date: z.string(), tMax: z.number(), tMin: z.number(), precipProb: z.number().nullable(), code: z.number(), label: z.string(), rainy: z.boolean() })).default([]) });
export async function POST(req: Request) {
  const limited = guard(req); if (limited) return limited;
  try {
    const { trip, message, forecast } = Body.parse(await req.json());
    return NextResponse.json(await handleChat(trip, message, forecast));
  } catch (e) { return handleError(e); }
}
