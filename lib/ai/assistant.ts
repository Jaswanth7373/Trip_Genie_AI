import { attractionsFor, getAttraction } from "@/data/attractions";
import { DESTINATIONS } from "@/data/destinations";
import { resolveDestination } from "@/lib/destinations/resolve";
import { callGeminiJson, isGeminiConfigured } from "@/lib/ai/gemini";
import { CHAT_SYSTEM, chatPrompt } from "@/lib/ai/prompts";
import { computeBudget, haversineKm, transportOptions, resolveMode } from "@/lib/budget/engine";
import { optimizeTrip } from "@/lib/budget/optimizer";
import { buildTrip, toActivity } from "@/lib/planner/generator";
import { inr } from "@/lib/utils";
import type { DayWeather } from "@/lib/weather/openMeteo";
import { ChatCommandSchema, STAYS, type ChatCommand, type Interest, type Trip } from "@/lib/validation/schemas";

const THEME: [RegExp, Interest][] = [[/beach|sea|coast/, "beaches"], [/wildlife|animal|safari|elephant|tiger/, "wildlife"], [/temple|spiritual|yoga|church|monaster/, "spirituality"], [/trek|advent|raft|paraglid/, "adventure"], [/fort|palace|histor|sightsee|monument|heritage/, "historical"], [/shop|market|bazaar/, "shopping"], [/food|eat|cafe|restaurant/, "food"], [/museum|cultur|dance|art/, "culture"], [/nature|waterfall|garden|hill|tea|plantation|lake/, "nature"], [/photo|view|sunset/, "photography"]];
const themeOf = (w?: string): Interest | undefined => (w ? THEME.find(([r]) => r.test(w.toLowerCase()))?.[1] : undefined);

export function parseIntent(msg: string): ChatCommand {
  const t = msg.toLowerCase();
  const amt = t.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lac)?/) ?? t.match(/\b(\d+(?:\.\d+)?)\s*(k|lakh|lac)\b/) ?? (/budget|cost|under|reduce|cut|lower|raise|increase/.test(t) ? t.match(/\bto\s+([\d,]{4,})\b/) : null);
  if (amt && /budget|cost|reduce|cut|lower|raise|increase|under|within|afford|cheaper/.test(t)) {
    const v = parseFloat(amt[1].replace(/,/g, "")) * (amt[2] === "k" ? 1000 : amt[2] ? 100000 : 1);
    if (v >= 1000) return { action: "set_budget", budget: Math.round(v) };
  }
  const rep = t.match(/(?:replace|swap|change|substitute|remove)\s+(?:the\s+|a\s+|my\s+)?(.+?)\s+(?:with|for|to|by)\s+(?:a\s+|an\s+|the\s+|some\s+)?(.+?)(?:[.?!]|$)/) ?? t.match(/instead of\s+(?:the\s+)?(.+?),?\s+(?:add|do|have|include)\s+(?:a\s+|an\s+)?(.+?)(?:[.?!]|$)/);
  if (rep) return { action: "replace_activity", from: rep[1], to: rep[2] };
  if (/best weather|weather.*(best|nicest|good)|which day.*(weather|rain|sunny)|rain/.test(t)) return { action: "best_weather" };
  const near = t.match(/(?:near|around|close to|nearby)\s+([a-z' ]+?)(?:[.?!]|$)/);
  if (/more (?:activities|places|things|attractions)|what else|nearby|suggest .*(?:near|more)/.test(t) || (near && /activit|place|attraction|thing/.test(t))) return { action: "nearby", near: near?.[1] };
  const stay = /luxury/.test(t) ? "luxury" : /premium/.test(t) ? "premium" : /budget (?:hotel|stay)|cheaper (?:hotel|stay)|cheap (?:hotel|stay)|hostel|homestay/.test(t) ? "budget" : /standard|mid-?range|comfortable/.test(t) ? "standard" : undefined;
  if (stay && /hotel|stay|accommodation|room|resort/.test(t)) return { action: "set_stay", stay };
  const tr = /by train|train/.test(t) ? "train" : /\bbus\b/.test(t) ? "bus" : /flight|fly/.test(t) ? "flight" : /rental|self-?drive/.test(t) ? "rental" : /\bcar\b|cab/.test(t) ? "car" : /cheapest transport|economical transport/.test(t) ? "flexible" : undefined;
  if (tr && /transport|travel|switch|use|go|get|by|change/.test(t)) return { action: "set_transport", transport: tr };
  if (/relax|slower|less packed|fewer/.test(t)) return { action: "set_pace", pace: "relaxed" };
  if (/pack more|more packed|busier|add more/.test(t)) return { action: "set_pace", pace: "packed" };
  if (/why|explain|reason/.test(t)) return { action: "explain" };
  return { action: "unknown" };
}

export interface ChatResult { reply: string; trip: Trip; changed: boolean; command: ChatCommand }

export async function handleChat(trip: Trip, message: string, forecast: DayWeather[] = []): Promise<ChatResult> {
  let cmd = parseIntent(message);
  if (isGeminiConfigured() && cmd.action === "unknown") {
    try { cmd = await callGeminiJson(CHAT_SYSTEM, chatPrompt(trip, message), ChatCommandSchema, { timeoutMs: 4500, retries: 0 }); } catch { /* keep rule result */ }
  }
  const same = (reply: string, changed = false, t = trip): ChatResult => ({ reply, trip: t, changed, command: cmd });
  const dest = resolveDestination(trip.request);
  const before = computeBudget(trip);
  const rebuild = (patch: Partial<Trip["request"]>, regen = false) => buildTrip({ ...trip.request, ...patch }, { frugal: trip.frugal, id: trip.id, createdAt: trip.createdAt, chat: trip.chat, keepDays: regen ? undefined : trip.days, prevNotes: trip.notes });

  switch (cmd.action) {
    case "set_budget": {
      const t = rebuild({ budget: cmd.budget! });
      const b = computeBudget(t);
      if (b.total <= cmd.budget!) return same(`Done. Budget set to ${inr(cmd.budget!)}. Your plan costs about ${inr(b.total)} (estimate), leaving ${inr(b.remaining)}.`, true, t);
      const r = optimizeTrip(t);
      if (r.fits) return same(`I set the budget to ${inr(cmd.budget!)} and updated your trip: ${r.steps.join("; ")}. New estimate: ${inr(computeBudget(r.trip).total)}.`, true, r.trip);
      return same(`${inr(cmd.budget!)} is too low for this plan even after my cheapest changes (${r.steps.join("; ") || "none possible"}). ${r.suggestions.join(" ")}`, true, r.trip);
    }
    case "replace_activity": {
      const fromTheme = themeOf(cmd.from), toTheme = themeOf(cmd.to);
      if (!toTheme) return same(`I couldn't tell what you'd like instead of "${cmd.from}". Try "replace the beach visit with wildlife".`);
      const matches = trip.days.flatMap((d) => d.activities.map((a) => ({ d, a }))).filter(({ a }) => { const at = getAttraction(a.attractionId ?? ""); return (at && ((fromTheme && at.interests.includes(fromTheme)) || (cmd.from && a.name.toLowerCase().includes(cmd.from.replace(/^the /, ""))))) || (!at && ((fromTheme && a.category.toLowerCase().includes(fromTheme.slice(0, 4))) || (cmd.from && a.name.toLowerCase().includes(cmd.from.replace(/^the /, ""))))); });
      if (!matches.length) return same(`I couldn't find "${cmd.from}" in your itinerary.`);
      const used = new Set(trip.days.flatMap((d) => d.activities.map((a) => a.attractionId)));
      const m = matches[0];
      const origin = getAttraction(m.a.attractionId ?? "") ?? { lat: m.a.lat ?? dest.lat, lng: m.a.lng ?? dest.lng };
      const cands = attractionsFor(dest.id).filter((a) => !used.has(a.id) && a.interests.includes(toTheme) && !(trip.request.accessibility && a.intensity >= 2)).sort((x, y) => haversineKm(origin, x) - haversineKm(origin, y));
      const already = trip.days.flatMap((d) => d.activities.filter((a) => a.attractionId && a.attractionId !== m.a.attractionId && getAttraction(a.attractionId)?.interests.includes(toTheme)).map((a) => `${a.name} (day ${d.day})`));
      if (!cands.length && already.length) return same(`Your plan already includes ${already.join(", ")}, and ${dest.name} has no other unused "${cmd.to}" options in our curated data, so I left it unchanged.`);
      if (!cands.length) return same(`${dest.name} has no more unused "${cmd.to}" options in our curated data, so I left your plan unchanged.`);
      const alt = cands[0];
      const t: Trip = { ...trip, days: trip.days.map((d) => d.day !== m.d.day ? d : { ...d, activities: d.activities.map((a) => a.id !== m.a.id ? a : { ...toActivity(alt, a.slot, d.day, "Added via chat"), swappedFrom: a.name }) }) };
      const nb = computeBudget(t);
      return same(`Your itinerary has been updated. On day ${m.d.day}, ${m.a.name} was replaced with ${alt.name}. Estimated total is now ${inr(nb.total)} (${nb.total >= before.total ? "+" : "−"}${inr(Math.abs(nb.total - before.total))}).`, true, t);
    }
    case "best_weather": {
      const withDates = trip.days.filter((d) => d.date);
      const rows = withDates.map((d) => ({ d, w: forecast.find((f) => f.date === d.date) })).filter((x) => x.w) as { d: Trip["days"][number]; w: DayWeather }[];
      if (!rows.length) return same("I don't have a forecast for your dates. Open-Meteo only covers about 16 days ahead, and I won't guess from climate averages. Add dates within that window to see this.");
      const best = rows.sort((a, b) => (a.w.precipProb ?? 100) - (b.w.precipProb ?? 100) || b.w.tMin - a.w.tMin)[0];
      return same(`Day ${best.d.day} (${best.d.date}) looks best: ${best.w.label}, ${best.w.tMin}–${best.w.tMax}°C, ${best.w.precipProb ?? "n/a"}% rain chance.`);
    }
    case "nearby": {
      const used = new Set(trip.days.flatMap((d) => d.activities.map((a) => a.attractionId)));
      const q = cmd.near?.trim().toLowerCase();
      const other = q ? DESTINATIONS.find((d) => d.id !== dest.id && d.aliases.some((al) => q.includes(al))) : undefined;
      if (other) { const o = attractionsFor(other.id); return same(`Curated places in ${other.name}: ${o.slice(0, 5).map((a) => `${a.name} (${a.cost ? "≈" + inr(a.cost) : "free"}/person)`).join("; ")}. These are outside your current ${dest.name} plan; start a ${other.name} trip to schedule them.`); }
      let list = attractionsFor(dest.id).filter((a) => !used.has(a.id));
      const scoped = q ? list.filter((a) => a.area.toLowerCase().includes(q) || q.includes(a.area.toLowerCase()) || a.name.toLowerCase().includes(q)) : [];
      if (q && !scoped.length) return same(`I don't have more curated places near "${cmd.near}". Other unused options in ${dest.name}: ${list.slice(0, 3).map((a) => a.name).join(", ") || "none"}.`);
      list = scoped.length ? scoped : list;
      return same(list.length ? `More to consider${q ? ` near ${cmd.near}` : ""}: ${list.slice(0, 4).map((a) => `${a.name} (${a.area}, ~${a.cost ? inr(a.cost) : "free"}/person)`).join("; ")}. Say "replace X with Y" to swap one in.` : "You've already used every curated place for this destination.");
    }
    case "set_stay": {
      const tier = cmd.stay!;
      const t = rebuild({ stay: tier });
      return same(`Stay changed to ${tier}. Estimated total moves from ${inr(before.total)} to ${inr(computeBudget(t).total)}.`, true, t);
    }
    case "set_transport": {
      const opts = transportOptions({ ...trip.request, transport: cmd.transport! }, dest);
      const r = resolveMode({ ...trip.request, transport: cmd.transport! }, opts);
      const t = rebuild({ transport: cmd.transport! });
      return same(`${r.note ?? `Transport set to ${r.mode}.`} Estimated total: ${inr(computeBudget(t).total)} (was ${inr(before.total)}).`, true, t);
    }
    case "set_pace": {
      const t = rebuild({ pace: cmd.pace! }, true);
      return same(`Pace set to ${cmd.pace}. I rebuilt the itinerary with ${cmd.pace === "relaxed" ? "fewer activities per day" : "more activities per day"}. New estimate: ${inr(computeBudget(t).total)}.`, true, t);
    }
    case "explain":
      return same(trip.reasons.slice(-3).map((r) => `${r.item}: ${r.why}`).join(" "));
    default:
      return same(`I can: change the budget ("reduce to ₹40,000"), swap activities ("replace the beach with wildlife"), suggest places ("more activities near Munnar"), change stay/transport/pace, or tell you the best-weather day. Which would you like?`);
  }
}
export { STAYS };
