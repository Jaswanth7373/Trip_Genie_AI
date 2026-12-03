import { getDestination } from "@/data/destinations";
import { callGeminiJson, isGeminiConfigured } from "@/lib/ai/gemini";
import { CUSTOM_PLAN_SYSTEM, PLAN_SYSTEM, customPlanPrompt, planPrompt } from "@/lib/ai/prompts";
import { lookupPlaces } from "@/lib/destinations/lookup";
import { makeCustomDestination, resolveDestination } from "@/lib/destinations/resolve";
import { buildTrip, slotsFor } from "@/lib/planner/generator";
import { AiCustomPlanSchema, AiPlanSchema, TripRequestSchema, TripSchema, type AiCustomPlan, type AiPlan, type Trip, type TripRequest } from "@/lib/validation/schemas";

/** Plans a trip. Supports both the 12 curated destinations and any user-entered custom destination. */
export async function planTrip(input: unknown): Promise<{ trip: Trip; warnings: string[] }> {
  let req: TripRequest = TripRequestSchema.parse(input);
  const curated = getDestination(req.destinationId);

  if (!curated && !req.customDestination) {
    const cleanName = req.destinationId.replace(/^custom-/, "").replace(/-/g, " ");
    const matches = await lookupPlaces(cleanName, true);
    const top = matches[0];
    req = {
      ...req,
      customDestination: makeCustomDestination(top?.name ?? cleanName, {
        state: top?.state,
        lat: top?.lat,
        lng: top?.lng,
        imageUrl: top?.imageUrl,
      }),
    };
  }

  const dest = resolveDestination(req);
  const warnings: string[] = [];
  let ai: AiPlan | null = null;
  let customAi: AiCustomPlan | null = null;
  const slots = Array.from({ length: req.days }, (_, i) => slotsFor(req.pace, i, req.days) as string[]);

  if (isGeminiConfigured()) {
    try {
      if (curated) {
        ai = await callGeminiJson(PLAN_SYSTEM, planPrompt(req, slots), AiPlanSchema);
      } else {
        customAi = await callGeminiJson(CUSTOM_PLAN_SYSTEM, customPlanPrompt(req, dest, slots), AiCustomPlanSchema);
      }
    } catch (e) {
      warnings.push(`AI planning unavailable (${(e as Error).message}); used the built-in planner instead.`);
    }
  } else {
    warnings.push("Demo mode: no GEMINI_API_KEY set, so the built-in planner was used.");
  }

  const trip = TripSchema.parse(buildTrip(req, { ai, customAi }));
  return { trip, warnings };
}
