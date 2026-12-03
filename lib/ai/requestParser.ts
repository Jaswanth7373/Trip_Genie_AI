import { DESTINATIONS } from "@/data/destinations";
import { DEFAULT_ORIGIN, ORIGINS } from "@/data/transport";
import { callGeminiJson, isGeminiConfigured } from "@/lib/ai/gemini";
import { PARSE_SYSTEM } from "@/lib/ai/prompts";
import { lookupPlaces } from "@/lib/destinations/lookup";
import { makeCustomDestination } from "@/lib/destinations/resolve";
import { todayISO } from "@/lib/utils";
import { INTERESTS, ParsedRequestSchema, type Interest, type ParsedRequest, type TripRequest } from "@/lib/validation/schemas";

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2 };
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const KW: Record<Interest, string[]> = {
  adventure: ["adventure", "trek", "rafting", "paragliding", "hiking"], nature: ["nature", "scenic", "hills", "waterfall", "greenery"], beaches: ["beach"],
  historical: ["histor", "fort", "heritage", "monument", "palace", "sightseeing"], food: ["food", "cuisine", "foodie"], shopping: ["shopping", "market"],
  spirituality: ["spiritual", "temple", "yoga", "pilgrim"], culture: ["cultur"], wildlife: ["wildlife", "safari", "animals"], photography: ["photograph"],
};
const num = (s: string) => (/^\d+$/.test(s) ? parseInt(s, 10) : WORDS[s]);

export function parseHeuristic(text: string, today = todayISO()): ParsedRequest {
  const t = text.toLowerCase().replace(/\s+/g, " ");
  const out: ParsedRequest = {};
  // budget
  const mult = (u?: string) => (!u ? 1 : u === "k" ? 1000 : 100000);
  const b = t.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lac|l)?\b/) ?? t.match(/(?:under|below|within|upto|up to|budget(?: of)?|around|about)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lac)?/) ?? t.match(/\b(\d+(?:\.\d+)?)\s*(k)\b/);
  if (b) { const v = parseFloat(b[1].replace(/,/g, "")) * mult(b[2]); if (v >= 1000) out.budget = Math.round(v); }
  // days
  const d = t.match(/(\d+)\s*-?\s*days?\b/) ?? t.match(/(\d+)\s*nights?/);
  if (d) out.days = /night/.test(d[0]) ? parseInt(d[1], 10) + 1 : parseInt(d[1], 10);
  else if (/weekend/.test(t)) out.days = 2; else if (/\ba week\b|one week/.test(t)) out.days = 7;
  // travelers
  const tv = t.match(/family of (\w+)/) ?? t.match(/(\w+)\s+(?:people|persons|pax|adults|travell?ers|members|friends|of us)\b/) ?? t.match(/\bfor\s+(\w+)\b(?!\s*(?:days?|nights?|k\b|weeks?))/);
  const n = tv ? num(tv[1]) : undefined;
  if (n && n >= 1 && n <= 20) out.travelers = n;
  // companion
  if (/\bsolo\b|alone|myself/.test(t)) { out.companion = "solo"; out.travelers ??= 1; }
  else if (/couple|honeymoon|wife|husband|partner|girlfriend|boyfriend/.test(t)) { out.companion = "couple"; out.travelers ??= 2; }
  else if (/famil|kids|children|parents/.test(t)) out.companion = "family";
  else if (/friends|buddies|gang/.test(t)) out.companion = "friends";
  else if (/corporate|colleagues|office|offsite|team/.test(t)) out.companion = "corporate";
  // origin: "from X" else a known city that isn't the destination
  const fm = text.match(/\bfrom\s+([A-Za-z][A-Za-z ]{1,28}?)(?=\s+(?:to|for|under|with|in|on)\b|[,.]|$)/i);
  if (fm) out.origin = fm[1].trim();
  // destination
  const hits = DESTINATIONS.flatMap((x) => x.aliases.map((a) => ({ id: x.id, i: t.search(new RegExp(`\\b${a.replace(/'/g, "'?")}\\b`)) }))).filter((h) => h.i >= 0).sort((a, b) => a.i - b.i);
  const originCity = ORIGINS.find((o) => o.aliases.some((a) => new RegExp(`\\b${a}\\b\\s+to\\b|\\bfrom\\s+${a}\\b`).test(t)));
  const destHit = hits.find((h) => !(originCity && originCity.aliases.some((a) => DESTINATIONS.find((x) => x.id === h.id)?.aliases.includes(a)))) ?? hits[0];
  if (destHit) out.destinationId = destHit.id;
  else {
    const customMatch = text.match(/\b(?:to|visit|explore|in)\s+([A-Z][A-Za-z.'-]*(?:\s+[A-Z][A-Za-z.'-]*){0,2}|[a-z][a-z.'-]{2,24})(?=\s+(?:for|under|with|in|on|by|from)\b|[,.!?]|$)/);
    if (customMatch) {
      const cand = customMatch[1].trim();
      const lower = cand.toLowerCase();
      const isOrigin = originCity?.aliases.some((a) => a === lower) || out.origin?.toLowerCase() === lower;
      const stop = /^(budget|beach|beaches|nature|hills|mountains|temple|temples|family|friends|solo|couple|a|an|the|india)$/i;
      if (!isOrigin && !stop.test(lower)) out.customDestinationName = cand;
    }
  }
  if (!out.origin && originCity) out.origin = originCity.name;
  // interests / stay / transport / pace / food
  const ints = INTERESTS.filter((i) => KW[i].some((k) => t.includes(k)));
  if (ints.length) out.interests = ints;
  if (/luxury/.test(t)) out.stay = "luxury"; else if (/premium/.test(t)) out.stay = "premium";
  else if (/budget (?:hotel|stay|accommodation)|cheap (?:hotel|stay)|hostel|homestay|economical (?:hotel|stay)/.test(t)) out.stay = "budget";
  else if (/comfortable|standard|mid-?range|3-?star/.test(t)) out.stay = "standard";
  if (/rental|self-?drive/.test(t)) out.transport = "rental"; else if (/\btrain\b/.test(t)) out.transport = "train"; else if (/\bbus\b/.test(t)) out.transport = "bus";
  else if (/flight|\bfly\b/.test(t)) out.transport = "flight"; else if (/\bcab\b|\bcar\b|road trip|drive/.test(t)) out.transport = "car"; else if (/economical transport|cheap transport/.test(t)) out.transport = "flexible";
  if (/relax|slow|leisure|easy/.test(t)) out.pace = "relaxed"; else if (/packed|busy|action-packed|cover everything/.test(t)) out.pace = "packed";
  if (/vegan/.test(t)) out.food = "vegetarian"; else if (/vegetarian|\bveg\b|jain/.test(t)) out.food = "vegetarian";
  // start date
  const iso = t.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const dm = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTHS.join("|")})[a-z]*`)) ?? t.match(new RegExp(`\\b(${MONTHS.join("|")})[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`));
  if (iso) out.startDate = iso[1];
  else if (dm) {
    const [day, mon] = /^\d/.test(dm[1]) ? [parseInt(dm[1], 10), dm[2]] : [parseInt(dm[2], 10), dm[1]];
    const mi = MONTHS.indexOf(mon), y = parseInt(today.slice(0, 4), 10);
    let cand = `${y}-${String(mi + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (cand < today) cand = `${y + 1}${cand.slice(4)}`;
    if (day >= 1 && day <= 31) out.startDate = cand;
  }
  return out;
}

export const ESSENTIALS: { key: "destinationId" | "days" | "travelers" | "budget"; question: string }[] = [
  { key: "destinationId", question: "Which destination would you like (or tell us your interests and we'll suggest some)?" },
  { key: "days", question: "How many days is the trip?" },
  { key: "travelers", question: "How many people are travelling?" },
  { key: "budget", question: "What is your total budget in ₹?" },
];
export const missingEssentials = (p: ParsedRequest) => ESSENTIALS.filter((e) => p[e.key] == null);

export async function parseRequestText(text: string): Promise<{ parsed: ParsedRequest; source: "gemini" | "rules"; missing: typeof ESSENTIALS }> {
  const rules = parseHeuristic(text);
  let parsed = rules, source: "gemini" | "rules" = "rules";
  if (isGeminiConfigured()) {
    try {
      const ai = await callGeminiJson(PARSE_SYSTEM, text, ParsedRequestSchema, { timeoutMs: 4500, retries: 0 });
      const known = DESTINATIONS.some((d) => d.id === ai.destinationId);
      parsed = { ...rules, ...Object.fromEntries(Object.entries(ai).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length))) } as ParsedRequest;
      if (!known && ai.destinationId && !ai.customDestinationName) {
        parsed.customDestinationName = ai.destinationId;
        parsed.destinationId = rules.destinationId;
      }
      source = "gemini";
    } catch { /* fall back to rules */ }
  }
  if (!parsed.destinationId && parsed.customDestinationName) {
    const matches = await lookupPlaces(parsed.customDestinationName, true);
    const top = matches[0];
    const custom = makeCustomDestination(top?.name ?? parsed.customDestinationName, {
      state: top?.state,
      lat: top?.lat,
      lng: top?.lng,
      imageUrl: top?.imageUrl,
    });
    parsed = { ...parsed, destinationId: custom.id, customDestination: custom };
  }
  return { parsed, source, missing: missingEssentials(parsed) };
}

/** Fill defaults for non-essential fields. Essentials must be present. */
export function toRequest(p: ParsedRequest): Omit<TripRequest, "destinationId" | "days" | "travelers" | "budget"> & Partial<Pick<TripRequest, "destinationId" | "days" | "travelers" | "budget">> {
  const travelers = p.travelers ?? undefined;
  return {
    origin: p.origin ?? DEFAULT_ORIGIN, originAssumed: !p.origin, destinationId: p.destinationId ?? undefined, customDestination: p.customDestination ?? undefined, days: p.days ?? undefined, travelers, budget: p.budget ? Math.round(p.budget) : undefined,
    startDate: p.startDate ?? undefined, companion: p.companion ?? (travelers === 1 ? "solo" : travelers === 2 ? "couple" : "friends"),
    interests: p.interests ?? [], stay: p.stay ?? "standard", transport: p.transport ?? "flexible", pace: p.pace ?? "balanced", food: p.food ?? "any", special: p.special ?? undefined, accessibility: false,
  };
}
