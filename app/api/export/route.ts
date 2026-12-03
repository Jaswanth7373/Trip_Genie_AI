import { z } from "zod";
import { createElement } from "react";
import { fail, handleError } from "@/lib/api";
import { TripSchema } from "@/lib/validation/schemas";
import { TripPdf } from "@/lib/pdf/TripPdf";

export const runtime = "nodejs";

let fontsReady = false;
async function ensurePdfFonts() {
  if (fontsReady) return;
  const [{ registerStdFonts }, helvetica, helveticaBold, helveticaOblique, helveticaBoldOblique] = await Promise.all([
    import("pdfkit"),
    import("pdfkit/standard-fonts/Helvetica"),
    import("pdfkit/standard-fonts/HelveticaBold"),
    import("pdfkit/standard-fonts/HelveticaOblique"),
    import("pdfkit/standard-fonts/HelveticaBoldOblique"),
  ]);
  registerStdFonts(helvetica.default, helveticaBold.default, helveticaOblique.default, helveticaBoldOblique.default);
  fontsReady = true;
}

export async function POST(req: Request) {
  try {
    const { trip, weather } = z.object({ trip: TripSchema, weather: z.any().nullish() }).parse(await req.json());
    await ensurePdfFonts();
    const { renderToBuffer } = await import("@react-pdf/renderer");
    const buf = await renderToBuffer(createElement(TripPdf, { trip, weather }) as never);
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="trip.pdf"' } });
  } catch (e) { if (e instanceof Error && /render/i.test(e.message)) return fail("PDF generation failed", 500); return handleError(e); }
}
