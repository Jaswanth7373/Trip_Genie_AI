import { attractionsFor, getAttraction, type Attraction } from "@/data/attractions";
import { getDestination } from "@/data/destinations";
import { haversineKm, resolveMode, stayOptions, transportOptions } from "@/lib/budget/engine";
import { resolveDestination, type ResolvedDestination } from "@/lib/destinations/resolve";
import { addDays, uid } from "@/lib/utils";
import type { Activity, AiCustomPlan, AiPlan, Day, Interest, Slot, Trip, TripRequest } from "@/lib/validation/schemas";

const fmtHours = (h: number) => (h % 1 === 0 ? `${h} hour${h > 1 ? "s" : ""}` : `${h} hours`);

export function slotsFor(pace: TripRequest["pace"], dayIdx: number, total: number): Slot[] {
  let s: Slot[] = pace === "relaxed" ? ["morning", "evening"] : ["morning", "afternoon", "evening"];
  if (total > 1 && dayIdx === 0) s = pace === "relaxed" ? ["evening"] : s.filter((x) => x !== "morning");
  if (total > 1 && dayIdx === total - 1) s = ["morning"];
  return s;
}

export function scoreAttraction(a: Attraction, req: TripRequest, frugal: boolean, destInterests: string[]): number {
  const wanted = req.interests.length ? req.interests : (destInterests as string[]);
  let s = a.interests.filter((i) => (wanted as string[]).includes(i)).length * 3 + 0.5;
  if (a.local) s += 0.5;
  if (req.companion === "couple" && a.best === "evening") s += 0.3;
  if (req.companion === "family" && a.intensity === 1) s += 0.3;
  if (frugal) s -= a.cost / 150;
  return s;
}

export function toActivity(a: Attraction, slot: Slot, day: number, note?: string): Activity {
  return { id: `d${day}-${slot}-${a.id}`, slot, attractionId: a.id, name: a.name, description: a.desc, location: `${a.area}, ${getDestination(a.destId)?.name ?? ""}`, lat: a.lat, lng: a.lng, costPerPerson: a.cost, duration: fmtHours(a.hours), category: a.category, indoor: a.indoor, note };
}

const filler = (slot: Slot, day: number, dest: string): Activity => ({ id: `d${day}-${slot}-free`, slot, name: "Free time & local food", description: "Unscheduled time to rest, shop or eat locally.", location: dest, costPerPerson: 0, duration: "2 hours", category: "Leisure", indoor: true });

export function explainActivity(a: Activity, req: TripRequest): string {
  const at = a.attractionId ? getAttraction(a.attractionId) : undefined;
  if (!at) {
    if (a.category === "Leisure") return "Added as unscheduled time so the day isn't overpacked.";
    return `Tailored for your ${req.pace} ${req.companion} trip${req.interests.length ? ` with focus on ${req.interests.slice(0, 3).join(", ")}` : ""}.`;
  }
  const match = at.interests.filter((i) => req.interests.includes(i));
  const parts: string[] = [];
  parts.push(match.length ? `Matches your interest in ${match.join(", ")}.` : "Highly rated local highlight that fits the destination.");
  if (at.local) parts.push("A lesser-known local experience.");
  if (req.pace === "relaxed" && at.intensity === 1) parts.push("Low-effort, suits a relaxed pace.");
  if (req.companion === "family" && at.intensity <= 2) parts.push("Family-friendly effort level.");
  if (req.companion === "couple" && at.best === "evening") parts.push("Good for an evening together.");
  return parts.join(" ");
}

interface CustomTemplate {
  interest: Interest;
  title: (city: string) => string;
  desc: (city: string) => string;
  category: string;
  indoor: boolean;
  cost: number;
  hours: number;
  best: Slot;
}

const CUSTOM_TEMPLATES: CustomTemplate[] = [
  { interest: "historical", title: (c) => `${c} heritage & old-quarter walk`, desc: (c) => `Explore iconic landmarks, architecture, and historic streets in ${c}.`, category: "Heritage", indoor: false, cost: 150, hours: 3, best: "morning" },
  { interest: "culture", title: (c) => `${c} local museum & cultural centre`, desc: (c) => `Discover regional history, art, and traditions of ${c}.`, category: "Culture", indoor: true, cost: 200, hours: 2.5, best: "afternoon" },
  { interest: "food", title: (c) => `${c} regional food & café trail`, desc: (c) => `Sample local specialties, street eats, and popular neighbourhood cafés in ${c}.`, category: "Food", indoor: true, cost: 350, hours: 2, best: "evening" },
  { interest: "nature", title: (c) => `Scenic viewpoints & gardens of ${c}`, desc: (c) => `Unwind at parks, lakeside promenades, or scenic overlooks around ${c}.`, category: "Nature", indoor: false, cost: 100, hours: 3, best: "morning" },
  { interest: "shopping", title: (c) => `${c} craft bazaar & local market`, desc: (c) => `Browse local handicrafts, textiles, and souvenirs in ${c}'s main market.`, category: "Shopping", indoor: true, cost: 0, hours: 2, best: "evening" },
  { interest: "photography", title: () => `Golden-hour promenade & skyline views`, desc: (c) => `Capture late-afternoon light at ${c}'s most photogenic spot.`, category: "Sightseeing", indoor: false, cost: 0, hours: 2, best: "evening" },
  { interest: "spirituality", title: (c) => `Historic temples & quiet shrines of ${c}`, desc: (c) => `Morning visit to renowned spiritual sites and peaceful courtyards in ${c}.`, category: "Spiritual", indoor: true, cost: 0, hours: 2, best: "morning" },
  { interest: "adventure", title: (c) => `${c} outdoor excursion & trail`, desc: (c) => `Active half-day outdoor experience or scenic day excursion near ${c}.`, category: "Adventure", indoor: false, cost: 500, hours: 3.5, best: "morning" },
  { interest: "beaches", title: (c) => `Waterfront & coastal promenade in ${c}`, desc: (c) => `Relax along the shoreline or waterfront promenade in ${c}.`, category: "Nature", indoor: false, cost: 0, hours: 3, best: "evening" },
  { interest: "wildlife", title: (c) => `${c} nature reserve & botanical park`, desc: (c) => `Guided walk through local flora, birdlife, and green spaces around ${c}.`, category: "Wildlife", indoor: false, cost: 250, hours: 3, best: "morning" },
];

function offsetCoords(lat: number, lng: number, idx: number): { lat: number; lng: number } {
  const angle = (idx * 137.5 * Math.PI) / 180;
  const dist = 0.012 + (idx % 4) * 0.008;
  return {
    lat: Number((lat + Math.cos(angle) * dist).toFixed(4)),
    lng: Number((lng + Math.sin(angle) * dist).toFixed(4)),
  };
}

function generateCustomDays(req: TripRequest, dest: ResolvedDestination, frugal: boolean): Day[] {
  const wanted = req.interests.length ? req.interests : (["historical", "culture", "food", "nature", "shopping", "photography"] as Interest[]);
  const ranked = [...CUSTOM_TEMPLATES].sort((a, b) => {
    const ai = wanted.includes(a.interest) ? 1 : 0;
    const bi = wanted.includes(b.interest) ? 1 : 0;
    return bi - ai || (frugal ? a.cost - b.cost : 0);
  });

  let cursor = 0;
  const days: Day[] = [];
  for (let i = 0; i < req.days; i++) {
    const slots = slotsFor(req.pace, i, req.days);
    const activities: Activity[] = slots.map((slot) => {
      const idx = cursor++;
      const tpl = ranked.find((t, k) => (k >= idx % ranked.length) && t.best === slot) ?? ranked[idx % ranked.length];
      const coords = offsetCoords(dest.lat, dest.lng, idx + 1);
      const dayNum = i + 1;
      const suffix = idx >= ranked.length ? ` (Area ${Math.floor(idx / ranked.length) + 1})` : "";
      return {
        id: `d${dayNum}-${slot}-custom-${idx}`,
        slot,
        name: tpl.title(dest.name) + suffix,
        description: tpl.desc(dest.name),
        location: `${dest.name}${dest.state !== "Custom location" ? `, ${dest.state}` : ""}`,
        lat: coords.lat,
        lng: coords.lng,
        costPerPerson: frugal ? Math.round(tpl.cost * 0.5) : tpl.cost,
        duration: fmtHours(tpl.hours),
        category: tpl.category,
        indoor: tpl.indoor,
      };
    });
    const title = i === 0 ? `Arrive and explore ${dest.name}` : i === req.days - 1 && req.days > 1 ? `Final morning in ${dest.name}` : `Discover more of ${dest.name}`;
    days.push({ day: i + 1, date: req.startDate ? addDays(req.startDate, i) : undefined, title, activities });
  }
  return days;
}

export function generateDays(req: TripRequest, frugal: boolean): Day[] {
  const dest = resolveDestination(req);
  const allAttractions = attractionsFor(dest.id);
  if (!allAttractions.length) return generateCustomDays(req, dest, frugal);

  let pool = allAttractions.filter((a) => !(a.intensity === 3 && (req.pace === "relaxed" || req.accessibility || req.companion === "family")) && !(a.intensity >= 2 && req.accessibility));
  if (pool.length < 3) pool = allAttractions;
  const used = new Set<string>();
  const days: Day[] = [];
  let prevArea = "";
  for (let i = 0; i < req.days; i++) {
    const slots = slotsFor(req.pace, i, req.days);
    const free = pool.filter((a) => !used.has(a.id));
    const areas = [...new Set(free.map((a) => a.area))];
    const areaScore = (ar: string) => free.filter((a) => a.area === ar).map((a) => scoreAttraction(a, req, frugal, dest.interests)).sort((x, y) => y - x).slice(0, slots.length || 1).reduce((s, v) => s + v, 0) + (ar === prevArea ? 1 : 0);
    const area = areas.sort((a, b) => areaScore(b) - areaScore(a))[0] ?? "";
    const activities: Activity[] = [];
    let anchor: Attraction | undefined;
    for (const slot of slots) {
      const fit = (a: Attraction) => scoreAttraction(a, req, frugal, dest.interests) + (a.best === slot ? 1.5 : a.best === "any" ? 0.5 : -1);
      const left = pool.filter((a) => !used.has(a.id));
      const inArea = left.filter((a) => a.area === area);
      const near = anchor ? left.filter((a) => haversineKm(anchor!, a) <= 70) : left; // keep a day geographically coherent
      const pick = (inArea.length ? inArea : near).sort((a, b) => fit(b) - fit(a))[0];
      if (pick) { used.add(pick.id); anchor ??= pick; activities.push(toActivity(pick, slot, i + 1)); }
      else activities.push(filler(slot, i + 1, dest.name));
    }
    const title = i === 0 ? `Arrive and ease into ${area || dest.name}` : i === req.days - 1 && req.days > 1 ? "Final morning and departure" : `Explore ${area || dest.name}`;
    if (area) prevArea = area;
    days.push({ day: i + 1, date: req.startDate ? addDays(req.startDate, i) : undefined, title, activities });
  }
  return days;
}

/** Overlay a validated Gemini plan on the deterministic skeleton. Returns null if too many ids are invalid. */
export function overlayAiPlan(base: Day[], ai: AiPlan, destId: string): { days: Day[]; invalid: number } | null {
  const valid = new Map(attractionsFor(destId).map((a) => [a.id, a]));
  const seen = new Set<string>();
  let invalid = 0, total = 0;
  const days = base.map((d) => {
    const aiDay = ai.days.find((x) => x.day === d.day);
    const activities = d.activities.map((act) => {
      total++;
      const s = aiDay?.slots.find((x) => x.slot === act.slot);
      const at = s && valid.get(s.attractionId);
      if (!s || !at || seen.has(at.id)) { if (s) invalid++; if (act.attractionId) seen.add(act.attractionId); return act; }
      seen.add(at.id);
      return toActivity(at, act.slot, d.day, s.note);
    });
    return { ...d, title: aiDay?.title || d.title, activities };
  });
  if (total && invalid / total > 0.3) return null;
  return { days, invalid };
}

export function overlayCustomAiPlan(base: Day[], ai: AiCustomPlan, dest: ResolvedDestination, frugal: boolean): Day[] {
  let idx = 0;
  return base.map((d) => {
    const aiDay = ai.days.find((x) => x.day === d.day);
    const activities = d.activities.map((act) => {
      const s = aiDay?.slots.find((x) => x.slot === act.slot);
      if (!s) return act;
      const coords = offsetCoords(dest.lat, dest.lng, ++idx);
      return {
        id: `d${d.day}-${act.slot}-ai-${idx}`,
        slot: act.slot,
        name: s.name,
        description: s.description,
        location: `${s.area}, ${dest.name}`,
        lat: coords.lat,
        lng: coords.lng,
        costPerPerson: frugal ? Math.round((s.costPerPerson ?? 200) * 0.5) : Math.round(s.costPerPerson ?? 200),
        duration: fmtHours(s.hours ?? 2.5),
        category: s.category,
        indoor: s.indoor ?? false,
        note: s.note,
      };
    });
    return { ...d, title: aiDay?.title || d.title, activities };
  });
}

export interface BuildOpts { frugal?: boolean; ai?: AiPlan | null; customAi?: AiCustomPlan | null; id?: string; createdAt?: number; chat?: Trip["chat"]; keepDays?: Day[]; prevNotes?: string[] }

export function buildTrip(req: TripRequest, o: BuildOpts = {}): Trip {
  const dest = resolveDestination(req);
  const isCustom = !getDestination(req.destinationId);
  const frugal = !!o.frugal;
  const notes: string[] = [...(o.prevNotes ?? [])];
  let days = o.keepDays ?? generateDays(req, frugal);
  let source: Trip["source"] = "demo";
  if (o.ai && !o.keepDays && !isCustom) {
    const merged = overlayAiPlan(days, o.ai, dest.id);
    if (merged) { days = merged.days; source = "gemini"; if (merged.invalid) notes.push(`${merged.invalid} AI-suggested place(s) were not in our curated dataset and were replaced.`); }
    else notes.push("The AI plan referenced places outside our curated dataset, so a rule-based itinerary was used instead.");
  } else if (o.customAi && !o.keepDays && isCustom) {
    days = overlayCustomAiPlan(days, o.customAi, dest, frugal);
    source = "gemini";
  }
  const tOpts = transportOptions(req, dest);
  const mode = resolveMode(req, tOpts);
  if (mode.note) notes.push(mode.note);
  if (isCustom && source === "demo") notes.push(`"${dest.name}" is a custom destination outside our 12 curated cities, so general activity templates and estimated local costs were used.`);
  if (req.originAssumed) notes.push(`Starting city wasn't specified; assumed ${req.origin}. Change it in the planner to update transport estimates.`);
  if (!req.startDate) notes.push("No travel dates set, so weather forecast and season checks are unavailable.");
  else if (!isCustom && !dest.bestMonths.includes(new Date(req.startDate + "T00:00:00Z").getUTCMonth() + 1)) notes.push(`Your dates fall outside ${dest.name}'s usual best season (${dest.bestSeason}).`);
  const stay = stayOptions(req, dest).find((s) => s.tier === req.stay)!;
  const aiMeta = o.ai ?? o.customAi;
  const reasons = [
    ...(aiMeta?.reasons ?? []),
    { item: `Destination: ${dest.name}`, why: isCustom ? `Custom destination chosen by you${dest.state !== "Custom location" ? ` (${dest.state})` : ""}.` : `Suits ${req.companion} travel and covers ${dest.interests.filter((i) => req.interests.includes(i)).join(", ") || "its signature highlights"}. Best season ${dest.bestSeason}.` },
    { item: `Stay: ${req.stay}`, why: `${stay.rooms} room(s) for ${req.travelers} ${req.companion === "family" ? "family members" : "travelers"} × ${stay.nights} night(s), chosen to match your accommodation preference.` },
    { item: `Transport: ${mode.mode}`, why: req.transport === "flexible" ? "Cheapest practical option for this distance." : mode.note ?? "Matches your stated preference and is practical for the distance." },
  ];
  const tips = [
    ...(aiMeta?.tips ?? []),
    "All prices shown are planning estimates, not live prices. Check current fares and room rates before booking.",
    req.companion === "family" ? "Carry water, snacks and basic medicines; keep a flexible lunch break for children." : req.companion === "solo" ? "Share your live location with someone you trust and keep copies of ID." : "Book popular experiences a day ahead in peak season.",
    ...(isCustom ? [] : [`Best time to visit ${dest.name}: ${dest.bestSeason}.`]),
  ];
  const lab = req.companion === "friends" ? "friends" : req.companion;
  return {
    id: o.id ?? uid(), createdAt: o.createdAt ?? Date.now(),
    title: aiMeta?.title ?? `${req.days}-day ${dest.name} trip for ${lab}`,
    summary: aiMeta?.summary ?? `A ${req.pace} ${req.days}-day ${lab} trip to ${dest.name} for ${req.travelers}, built around ${req.interests.join(", ") || "local highlights"}. Costs are estimates calculated in code.`,
    request: req, days, stayTier: req.stay, transportMode: mode.mode, tips: [...new Set(tips)], reasons, notes: [...new Set(notes)], source, frugal, chat: o.chat ?? [],
  };
}
