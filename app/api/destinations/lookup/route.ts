import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError } from "@/lib/api";
import { lookupPlaceImage, lookupPlaces } from "@/lib/destinations/lookup";

const Q = z.object({
  q: z.string().trim().min(1).max(80),
  image: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const q = Q.parse(Object.fromEntries(new URL(req.url).searchParams));
    if (q.image === "only") {
      const imageUrl = await lookupPlaceImage(q.q);
      return NextResponse.json({ imageUrl: imageUrl ?? null });
    }
    const results = await lookupPlaces(q.q, q.image === "1");
    return NextResponse.json({ results });
  } catch (e) {
    return handleError(e);
  }
}
