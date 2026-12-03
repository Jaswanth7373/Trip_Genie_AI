import { resolveDestination } from "@/lib/destinations/resolve";
import { computeBudget, resolveMode, transportOptions } from "@/lib/budget/engine";
import { buildTrip } from "@/lib/planner/generator";
import { scoreDestinations } from "@/lib/recommendations/scoring";
import { inr } from "@/lib/utils";
import { STAYS, type Trip, type TripRequest } from "@/lib/validation/schemas";

export interface OptimizeResult {
  trip: Trip; steps: string[]; fits: boolean; minTotal: number; suggestions: string[];
  alternatives: { id: string; name: string; minTotal: number; score: number }[];
}

const rebuild = (t: Trip, req: TripRequest, frugal: boolean, regen: boolean) =>
  buildTrip(req, { frugal, id: t.id, createdAt: t.createdAt, chat: t.chat, keepDays: regen ? undefined : t.days, prevNotes: t.notes.filter((n) => !n.startsWith("Budget optimizer")) });

/** Greedy optimizer. Preserves destination, days, travelers and interests; lowers cost via transport, stay tier and paid activities. */
export function optimizeTrip(input: Trip): OptimizeResult {
  let cur = input;
  const steps: string[] = [];
  for (let i = 0; i < 8 && computeBudget(cur).total > cur.request.budget; i++) {
    const total = computeBudget(cur).total, req = cur.request, dest = resolveDestination(req);
    const cands: { trip: Trip; label: string }[] = [];
    const cheapest = resolveMode({ ...req, transport: "flexible" }, transportOptions(req, dest)).mode;
    if (cheapest !== cur.transportMode) cands.push({ trip: rebuild(cur, { ...req, transport: cheapest }, cur.frugal, false), label: `Switched transport to ${cheapest}` });
    const si = STAYS.indexOf(cur.stayTier);
    if (si > 0) cands.push({ trip: rebuild(cur, { ...req, stay: STAYS[si - 1] }, cur.frugal, false), label: `Moved stay (and food) from ${cur.stayTier} to ${STAYS[si - 1]}` });
    if (!cur.frugal) cands.push({ trip: rebuild(cur, req, true, true), label: "Replaced pricier activities with free or low-cost ones that match your interests" });
    const best = cands.map((c) => ({ ...c, t: computeBudget(c.trip).total })).filter((c) => c.t < total).sort((a, b) => a.t - b.t)[0];
    if (!best) break;
    steps.push(`${best.label}, saving ${inr(total - best.t)}`);
    cur = best.trip;
  }
  const b = computeBudget(cur), fits = b.total <= cur.request.budget;
  const suggestions: string[] = [];
  let alternatives: OptimizeResult["alternatives"] = [];
  if (!fits) {
    suggestions.push(`Even with the most economical choices this plan is about ${inr(b.total)}, which is ${inr(b.overBy)} over your ${inr(cur.request.budget)} budget.`);
    for (let d = cur.request.days - 1; d >= 1; d--) {
      const t = rebuild(cur, { ...cur.request, days: d }, true, true);
      if (computeBudget(t).total <= cur.request.budget) { suggestions.push(`Shortening to ${d} day${d > 1 ? "s" : ""} would fit (≈ ${inr(computeBudget(t).total)}).`); break; }
    }
    suggestions.push(`Raising the budget to about ${inr(Math.ceil(b.total / 500) * 500)} would make this trip workable.`);
    const input2 = { budget: cur.request.budget, travelers: cur.request.travelers, days: cur.request.days, interests: cur.request.interests, companion: cur.request.companion, startDate: cur.request.startDate };
    alternatives = scoreDestinations(input2).filter((s) => s.dest.id !== cur.request.destinationId).map((s) => {
      const t = buildTrip({ ...cur.request, destinationId: s.dest.id, stay: "budget", transport: "flexible" }, { frugal: true });
      return { id: s.dest.id, name: s.dest.name, minTotal: computeBudget(t).total, score: s.score };
    }).filter((a) => a.minTotal <= cur.request.budget).slice(0, 3);
  }
  const notes = [...cur.notes.filter((n) => !n.startsWith("Budget optimizer")), ...(steps.length ? [`Budget optimizer: ${steps.length} change(s) applied. ${fits ? "Plan now fits the budget." : "Budget still exceeded."}`] : [])];
  return { trip: { ...cur, notes }, steps, fits, minTotal: b.total, suggestions, alternatives: steps.length || !fits ? alternatives : [] };
}
