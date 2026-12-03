import { attractionsFor } from "@/data/attractions";
import { DESTINATIONS, getDestination } from "@/data/destinations";
import type { ResolvedDestination } from "@/lib/destinations/resolve";
import type { Trip, TripRequest } from "@/lib/validation/schemas";

export const PARSE_SYSTEM = `You extract travel requirements from a user's message for a trip planner. Return ONLY JSON with optional keys: origin (string), destinationId (one of: ${DESTINATIONS.map((d) => d.id).join(", ")} if it matches one of those), customDestinationName (string if the user asks for any other city, town, hill station, or country not in that list), startDate (YYYY-MM-DD), days (int), travelers (int), companion (solo|couple|family|friends|corporate), budget (INR number), interests (array of adventure|nature|beaches|historical|food|shopping|spirituality|culture|wildlife|photography), stay (budget|standard|premium|luxury), transport (train|bus|flight|car|rental|flexible), pace (relaxed|balanced|packed), food (any|vegetarian|non-vegetarian|vegan), special (string). Omit anything not stated. Never guess missing values.`;

export const PLAN_SYSTEM = `You are a travel itinerary planner. You may ONLY choose places from the provided attraction list by their id. Do not invent places, prices, coordinates, hotel names, flight/train schedules or availability. Do not state prices. Return ONLY JSON: {"title","summary","days":[{"day","title","slots":[{"slot":"morning|afternoon|evening","attractionId","note"}]}],"tips":[],"reasons":[{"item","why"}]}. Keep each day geographically coherent (same area) and respect the requested slots per day.`;

export const CUSTOM_PLAN_SYSTEM = `You are a travel itinerary planner for a custom destination chosen by the user. Suggest real, well-known sights, neighbourhoods, food spots, and experiences in that destination. Do not invent hotel names, flight/train schedules, or live availability. Return ONLY JSON: {"title","summary","days":[{"day","title","slots":[{"slot":"morning|afternoon|evening","name","description","area","category","indoor":boolean,"hours":number,"costPerPerson":number,"note"?}]}],"tips":[],"reasons":[{"item","why"}]}. Keep each day geographically coherent and respect the requested slots per day.`;

export function planPrompt(req: TripRequest, slotsPerDay: string[][]): string {
  const dest = getDestination(req.destinationId)!;
  const list = attractionsFor(dest.id).map((a) => `${a.id} | ${a.name} | area:${a.area} | ${a.category} | best:${a.best} | indoor:${a.indoor} | effort:${a.intensity}`).join("\n");
  return `Trip: ${req.days} days in ${dest.name} for ${req.travelers} (${req.companion}), pace ${req.pace}, interests: ${req.interests.join(", ") || "any"}, budget ₹${req.budget} (budget is checked by code; prefer cost-conscious picks). Special: ${req.special ?? "none"}. Accessibility needs: ${req.accessibility}.
Slots to fill per day (day 1..n): ${slotsPerDay.map((s, i) => `day ${i + 1}: ${s.join("/")}`).join("; ")}.
Allowed attractions (use each at most once):\n${list}`;
}

export function customPlanPrompt(req: TripRequest, dest: ResolvedDestination, slotsPerDay: string[][]): string {
  return `Trip: ${req.days} days in ${dest.name} (${dest.state}) for ${req.travelers} (${req.companion}), pace ${req.pace}, interests: ${req.interests.join(", ") || "any"}, budget ₹${req.budget}. Special: ${req.special ?? "none"}. Accessibility needs: ${req.accessibility}.
Slots to fill per day (day 1..n): ${slotsPerDay.map((s, i) => `day ${i + 1}: ${s.join("/")}`).join("; ")}.
Estimate reasonable entry/activity costPerPerson in INR (0 for free public places).`;
}

export const CHAT_SYSTEM = `You convert a user's chat message about their trip into ONE command. Return ONLY JSON: {"action": "set_budget|replace_activity|best_weather|nearby|set_stay|set_transport|set_pace|explain|unknown", "budget": number?, "from": string?, "to": string?, "near": string?, "stay": "budget|standard|premium|luxury"?, "transport": "train|bus|flight|car|rental|flexible"?, "pace": "relaxed|balanced|packed"?}. For replace_activity, "from" and "to" are interest/theme words (e.g. beach, wildlife, temple, adventure).`;

export const chatPrompt = (trip: Trip, msg: string) => `Trip: ${trip.title}. Current activities: ${trip.days.flatMap((d) => d.activities.map((a) => a.name)).join("; ")}.\nUser message: ${msg}`;
