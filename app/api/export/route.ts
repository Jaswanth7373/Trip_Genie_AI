import { z } from "zod";
import { createElement } from "react";
import { fail, handleError } from "@/lib/api";
import { TripSchema } from "@/lib/validation/schemas";
import { TripPdf } from "@/lib/pdf/TripPdf";

export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const { trip, weather } = z.object({ trip: TripSchema, weather: z.any().nullish() }).parse(await req.json());
    const { renderToBuffer } = await import("@react-pdf/renderer");
    const buf = await renderToBuffer(createElement(TripPdf, { trip, weather }) as never);
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="trip.pdf"' } });
  } catch (e) { if (e instanceof Error && /render/i.test(e.message)) return fail("PDF generation failed", 500); return handleError(e); }
}
