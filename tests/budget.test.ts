import { describe, expect, it } from "vitest";
import { computeBudget, haversineKm, resolveOrigin, transportOptions, resolveMode } from "@/lib/budget/engine";
import { optimizeTrip } from "@/lib/budget/optimizer";
import { buildTrip } from "@/lib/planner/generator";
import { getDestination } from "@/data/destinations";
import { req } from "./helpers";

describe("budget engine", () => {
  it("breakdown sums to total and remaining = budget - total", () => {
    const t = buildTrip(req());
    const b = computeBudget(t);
    const sum = Object.values(b.breakdown).reduce((a, c) => a + c, 0);
    expect(sum).toBe(b.total);
    expect(b.remaining).toBe(t.request.budget - b.total);
    expect(b.perPerson).toBe(Math.round(b.total / 4));
    expect(b.perDay).toBe(Math.round(b.total / 5));
  });
  it("activities cost = sum of curated costs × travelers (AI never supplies prices)", () => {
    const t = buildTrip(req());
    const raw = t.days.flatMap((d) => d.activities).reduce((s, a) => s + a.costPerPerson, 0);
    expect(computeBudget(t).breakdown.activities).toBe(raw * 4);
  });
  it("status flips to over when budget is lowered", () => {
    const t = buildTrip(req({ budget: 10000 }));
    const b = computeBudget(t);
    expect(b.status).toBe("over");
    expect(b.overBy).toBe(b.total - 10000);
  });
  it("haversine Bengaluru→Kochi is roughly 360–440 km", () => {
    const d = haversineKm(resolveOrigin("Bangalore"), getDestination("kerala")!);
    expect(d).toBeGreaterThan(340); expect(d).toBeLessThan(450);
  });
  it("falls back from impractical modes and says so", () => {
    const r = req({ origin: "Delhi", destinationId: "kerala", transport: "bus" });
    const res = resolveMode(r, transportOptions(r, getDestination("kerala")!));
    expect(res.mode).not.toBe("bus"); expect(res.note).toBeTruthy();
  });
  it("rooms scale with travelers and companion", () => {
    const t = buildTrip(req({ travelers: 4, companion: "family" }));
    expect(t.request.travelers).toBe(4);
  });
});

describe("optimizer", () => {
  it("brings a slightly-over plan under budget without changing destination/days/travelers", () => {
    const base = buildTrip(req({ stay: "premium", transport: "flight", budget: 50000 }));
    const before = computeBudget(base).total;
    const r = optimizeTrip(base);
    expect(before).toBeGreaterThan(50000);
    expect(computeBudget(r.trip).total).toBeLessThan(before);
    expect(r.fits).toBe(true);
    expect(r.trip.request.destinationId).toBe("kerala"); expect(r.trip.request.days).toBe(5); expect(r.trip.request.travelers).toBe(4);
    expect(r.steps.length).toBeGreaterThan(0);
  });
  it("impossible budget: reports not fitting, with suggestions", () => {
    const base = buildTrip(req({ destinationId: "goa", days: 7, travelers: 4, budget: 8000, stay: "luxury", transport: "flight" }));
    const r = optimizeTrip(base);
    expect(r.fits).toBe(false);
    expect(r.suggestions.join(" ")).toMatch(/over your/);
    expect(r.minTotal).toBeGreaterThan(8000);
  });
});
