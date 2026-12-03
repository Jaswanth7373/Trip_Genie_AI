import { NextResponse } from "next/server";
import { z } from "zod";
import { getDestination } from "@/data/destinations";
import { fail, handleError } from "@/lib/api";
import { addDays, todayISO } from "@/lib/utils";
import { fetchWeather } from "@/lib/weather/openMeteo";

const Q = z.object({
  dest: z.string(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  days: z.coerce.number().int().min(1).max(14).optional(),
});

export async function GET(req: Request) {
  try {
    const q = Q.parse(Object.fromEntries(new URL(req.url).searchParams));
    const d = getDestination(q.dest);
    const lat = d?.lat ?? q.lat;
    const lng = d?.lng ?? q.lng;
    if (lat == null || lng == null) return fail("Unknown destination", 404);
    const dates = q.start ? Array.from({ length: q.days ?? 1 }, (_, i) => addDays(q.start!, i)) : [];
    return NextResponse.json(await fetchWeather(lat, lng, dates, todayISO()));
  } catch (e) {
    return handleError(e);
  }
}
