import { describe, expect, it } from "vitest";
import { DEFAULT_WEIGHTS, normalizeWeights, scoreDestination, scoreDestinations } from "@/lib/recommendations/scoring";
import { getDestination } from "@/data/destinations";

const base = { budget: 50000, travelers: 4, days: 5, interests: ["beaches", "nature"] as ("beaches" | "nature")[], companion: "family" as const };
describe("destination scoring (heuristic)", () => {
  it("default weights sum to 1", () => expect(Object.values(DEFAULT_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1));
  it("normalizes custom weights", () => {
    const w = normalizeWeights({ budget: 2, interest: 2, weather: 0, companion: 0, duration: 0, accessibility: 0 });
    expect(w.budget).toBeCloseTo(0.5); expect(Object.values(w).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
  it("returns 12 scored destinations sorted descending with reasons", () => {
    const r = scoreDestinations(base);
    expect(r).toHaveLength(12);
    for (let i = 1; i < r.length; i++) expect(r[i - 1].score).toBeGreaterThanOrEqual(r[i].score);
    expect(r[0].reasons.length).toBeGreaterThan(0);
  });
  it("beach+nature family ranks Kerala or Goa-type destinations above Varanasi", () => {
    const r = scoreDestinations(base).map((s) => s.dest.id);
    expect(r.indexOf("kerala")).toBeLessThan(r.indexOf("varanasi"));
  });
  it("higher budget never lowers the budget-fit part", () => {
    const d = getDestination("goa")!;
    expect(scoreDestination(d, { ...base, budget: 90000 }).parts.budget).toBeGreaterThanOrEqual(scoreDestination(d, base).parts.budget);
  });
  it("weights change the ranking", () => {
    const a = scoreDestinations({ ...base, budget: 12000 }, { ...DEFAULT_WEIGHTS, budget: 1, interest: 0, weather: 0, companion: 0, duration: 0, accessibility: 0 });
    const b = scoreDestinations({ ...base, budget: 12000 }, { ...DEFAULT_WEIGHTS, budget: 0, interest: 1, weather: 0, companion: 0, duration: 0, accessibility: 0 });
    expect(a.map((x) => x.dest.id).join()).not.toBe(b.map((x) => x.dest.id).join());
  });
});
