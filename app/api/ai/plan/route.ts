import { NextResponse } from "next/server";
import { planTrip } from "@/lib/ai/travelPlanner";
import { guard, handleError } from "@/lib/api";

export const maxDuration = 60;
export async function POST(req: Request) {
  const limited = guard(req); if (limited) return limited;
  try {
    const body = await req.json();
    return NextResponse.json(await planTrip(body.request));
  } catch (e) { return handleError(e); }
}
