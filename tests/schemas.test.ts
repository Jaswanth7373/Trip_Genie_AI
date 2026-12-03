import { describe, expect, it } from "vitest";
import { AiPlanSchema, TripRequestSchema, TripSchema } from "@/lib/validation/schemas";
import { callGeminiJson } from "@/lib/ai/gemini";
import { parseHeuristic, missingEssentials } from "@/lib/ai/requestParser";
import { buildTrip } from "@/lib/planner/generator";
import { planTrip } from "@/lib/ai/travelPlanner";
import { req } from "./helpers";

describe("zod schemas", () => {
  it("rejects bad requests", () => {
    expect(TripRequestSchema.safeParse({ ...req(), days: 0 }).success).toBe(false);
    expect(TripRequestSchema.safeParse({ ...req(), budget: 10 }).success).toBe(false);
    expect(TripRequestSchema.safeParse({ ...req(), companion: "alien" }).success).toBe(false);
    expect(TripRequestSchema.safeParse({ ...req(), startDate: "tomorrow" }).success).toBe(false);
  });
  it("generated trips validate", () => expect(TripSchema.safeParse(buildTrip(req())).success).toBe(true));
  it("AiPlanSchema rejects malformed output", () => {
    expect(AiPlanSchema.safeParse({ title: "x" }).success).toBe(false);
    expect(AiPlanSchema.safeParse({ title: "Kerala trip", summary: "A nice trip to Kerala.", days: [{ day: 1, title: "d", slots: [{ slot: "noon", attractionId: "a" }] }], tips: [], reasons: [] }).success).toBe(false);
  });
});

describe("AI wrapper (Groq)", () => {
  const good = JSON.stringify({ title: "Kerala trip", summary: "A nice trip to Kerala.", days: [{ day: 1, title: "d", slots: [] }], tips: [], reasons: [] });
  it("retries once on malformed JSON then succeeds", async () => {
    let n = 0;
    const r = await callGeminiJson("s", "p", AiPlanSchema, { call: async () => (++n === 1 ? "not json {" : "```json\n" + good + "\n```") });
    expect(n).toBe(2); expect(r.title).toBe("Kerala trip");
  });
  it("throws after the retry also fails", async () => {
    let n = 0;
    await expect(callGeminiJson("s", "p", AiPlanSchema, { call: async () => { n++; return "{}"; } })).rejects.toThrow(/invalid after retry/);
    expect(n).toBe(2);
  });
  it("planTrip works with no API key (demo mode)", async () => {
    delete process.env.GROQ_API_KEY;
    const { trip, warnings } = await planTrip(req());
    expect(trip.source).toBe("demo"); expect(warnings[0]).toMatch(/Demo mode/);
  });
});

describe("natural-language extraction", () => {
  it("Kerala family prompt", () => {
    const p = parseHeuristic("Plan a 5-day family trip to Kerala for 4 under ₹50,000");
    expect(p).toMatchObject({ days: 5, travelers: 4, budget: 50000, destinationId: "kerala", companion: "family" });
    expect(missingEssentials(p)).toHaveLength(0);
  });
  it("Coorg friends prompt with origin", () => {
    const p = parseHeuristic("3-day trip Bengaluru to Coorg, 2 friends, ₹15,000");
    expect(p).toMatchObject({ days: 3, travelers: 2, budget: 15000, destinationId: "coorg", companion: "friends", origin: "Bengaluru" });
  });
  it("asks only for what's missing", () => {
    const p = parseHeuristic("We want a beach holiday for 3 days");
    const keys = missingEssentials(p).map((m) => m.key);
    expect(keys).toEqual(expect.arrayContaining(["destinationId", "travelers", "budget"]));
    expect(keys).not.toContain("days");
  });
  it("handles k-suffix budgets and 'from X' origins", () => {
    const p = parseHeuristic("4 day couple trip from Mumbai to Goa under 40k");
    expect(p).toMatchObject({ budget: 40000, days: 4, companion: "couple", travelers: 2, origin: "Mumbai", destinationId: "goa" });
  });
});
