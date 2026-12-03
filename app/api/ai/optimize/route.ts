import { NextResponse } from "next/server";
import { z } from "zod";
import { optimizeTrip } from "@/lib/budget/optimizer";
import { guard, handleError } from "@/lib/api";
import { TripSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const limited = guard(req); if (limited) return limited;
  try {
    const { trip } = z.object({ trip: TripSchema }).parse(await req.json());
    return NextResponse.json(optimizeTrip(trip));
  } catch (e) { return handleError(e); }
}
