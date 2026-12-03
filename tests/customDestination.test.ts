import { describe, expect, it } from "vitest";
import { parseHeuristic } from "@/lib/ai/requestParser";
import { computeBudget } from "@/lib/budget/engine";
import { optimizeTrip } from "@/lib/budget/optimizer";
import { makeCustomDestination, resolveDestination } from "@/lib/destinations/resolve";
import { buildTrip } from "@/lib/planner/generator";
import { TripRequestSchema, TripSchema } from "@/lib/validation/schemas";
import { suggestSwaps } from "@/lib/weather/swaps";
import { req } from "./helpers";

describe("custom destinations", () => {
  it("resolves custom destination metadata and fallback coordinates", () => {
    const custom = makeCustomDestination("Udaipur", { state: "Rajasthan, India", lat: 24.5854, lng: 73.7125 });
    const d = resolveDestination({ destinationId: custom.id, customDestination: custom });
    expect(d.name).toBe("Udaipur");
    expect(d.state).toBe("Rajasthan, India");
    expect(d.isCustom).toBe(true);
    expect(d.lat).toBeCloseTo(24.5854, 3);
  });

  it("extracts custom destination names in natural language", () => {
    const p = parseHeuristic("Plan a 4-day trip to Udaipur for 2 under ₹30,000");
    expect(p.customDestinationName).toBe("Udaipur");
    expect(p.days).toBe(4);
    expect(p.travelers).toBe(2);
    expect(p.budget).toBe(30000);
  });

  it("builds, budgets, optimizes, and weather-swaps a custom destination trip", () => {
    const custom = makeCustomDestination("Darjeeling", { state: "West Bengal, India", lat: 27.041, lng: 88.2663 });
    const r = TripRequestSchema.parse({
      ...req(),
      destinationId: custom.id,
      customDestination: custom,
      days: 3,
      budget: 25000,
      interests: ["nature", "culture"],
    });
    const trip = TripSchema.parse(buildTrip(r));
    expect(trip.days).toHaveLength(3);
    expect(trip.title).toContain("Darjeeling");
    expect(trip.days[0].activities.length).toBeGreaterThan(0);

    const budget = computeBudget(trip);
    expect(budget.total).toBeGreaterThan(0);

    const opt = optimizeTrip(trip);
    expect(opt.trip.request.destinationId).toBe(custom.id);

    const swaps = suggestSwaps(
      { ...trip, days: trip.days.map((d, idx) => (idx === 0 ? { ...d, date: "2026-12-10" } : d)) },
      [{ date: "2026-12-10", tMin: 12, tMax: 18, code: 61, label: "Light rain", rainy: true, precipProb: 80 }],
    );
    expect(Array.isArray(swaps)).toBe(true);
  });
});
