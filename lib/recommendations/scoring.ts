import { DESTINATIONS, type Destination } from "@/data/destinations";
import type { Companion, Interest } from "@/lib/validation/schemas";

/** Heuristic ranking, NOT a validated predictive model. Weights are user-configurable. */
export interface Weights { budget: number; interest: number; weather: number; companion: number; duration: number; accessibility: number }
export const DEFAULT_WEIGHTS: Weights = { budget: 0.3, interest: 0.25, weather: 0.15, companion: 0.15, duration: 0.1, accessibility: 0.05 };
export const WEIGHT_LABELS: Record<keyof Weights, string> = { budget: "Budget fit", interest: "Interest match", weather: "Season suitability", companion: "Companion fit", duration: "Trip length fit", accessibility: "Accessibility" };

export function normalizeWeights(w: Weights): Weights {
  const sum = Object.values(w).reduce((a, b) => a + Math.max(b, 0), 0);
  if (sum <= 0) return DEFAULT_WEIGHTS;
  return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, Math.max(v, 0) / sum])) as unknown as Weights;
}

export interface ScoreInput { budget: number; travelers: number; days: number; interests: Interest[]; companion: Companion; startDate?: string; accessibility?: boolean }
export interface Scored { dest: Destination; score: number; parts: Record<keyof Weights, number>; reasons: string[] }

const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function scoreDestination(d: Destination, i: ScoreInput, weights: Weights = DEFAULT_WEIGHTS): Scored {
  const w = normalizeWeights(weights);
  const ppd = i.budget / i.travelers / i.days;
  const { min, max } = d.budgetPerPersonPerDay;
  const budget = ppd >= max ? 1 : ppd >= min ? 0.6 + (0.4 * (ppd - min)) / (max - min) : clamp(((ppd - 0.7 * min) / (0.3 * min)) * 0.6);
  const matched = i.interests.filter((x) => d.interests.includes(x));
  const interest = i.interests.length ? matched.length / i.interests.length : 0.6;
  let weather = 0.5;
  if (i.startDate) {
    const m = new Date(i.startDate + "T00:00:00Z").getUTCMonth() + 1;
    const adj = [((m + 10) % 12) + 1, (m % 12) + 1];
    weather = d.bestMonths.includes(m) ? 1 : adj.some((x) => d.bestMonths.includes(x)) ? 0.5 : 0.15;
  }
  const idx = d.companions.indexOf(i.companion);
  const companion = idx < 0 ? 0.2 : idx < 2 ? 1 : 0.75;
  const [lo, hi] = d.idealDays;
  const duration = i.days >= lo && i.days <= hi ? 1 : clamp(1 - 0.25 * (i.days < lo ? lo - i.days : i.days - hi));
  const accessibility = i.accessibility ? d.accessibility : 0.8;
  const parts = { budget, interest, weather, companion, duration, accessibility };
  const score = Math.round(100 * (Object.keys(parts) as (keyof Weights)[]).reduce((s, k) => s + parts[k] * w[k], 0));
  const reasons: string[] = [];
  reasons.push(budget >= 0.6 ? `Your budget (≈₹${Math.round(ppd).toLocaleString("en-IN")}/person/day) fits this destination's typical range.` : `Budget looks tight: ≈₹${Math.round(ppd).toLocaleString("en-IN")}/person/day vs a typical ₹${min.toLocaleString("en-IN")}–${max.toLocaleString("en-IN")}.`);
  if (matched.length) reasons.push(`Matches your interests: ${matched.join(", ")}.`);
  if (i.startDate) reasons.push(weather === 1 ? `Your dates fall in the usual best season (${d.bestSeason}).` : `Your dates are outside the usual best season (${d.bestSeason}).`);
  if (idx >= 0) reasons.push(`Well suited to ${i.companion} travel.`);
  if (duration < 1) reasons.push(`Ideal trip length is ${lo}–${hi} days.`);
  return { dest: d, score, parts, reasons };
}

export const scoreDestinations = (i: ScoreInput, weights: Weights = DEFAULT_WEIGHTS) =>
  DESTINATIONS.map((d) => scoreDestination(d, i, weights)).sort((a, b) => b.score - a.score);
