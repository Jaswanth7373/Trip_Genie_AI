import { describe, expect, it } from "vitest";
import { splitWindow, isRainy } from "@/lib/weather/openMeteo";
import { applySwap, suggestSwaps } from "@/lib/weather/swaps";
import { buildTrip } from "@/lib/planner/generator";
import { handleChat, parseIntent } from "@/lib/ai/assistant";
import { computeBudget } from "@/lib/budget/engine";
import { req } from "./helpers";

describe("weather", () => {
  it("only dates inside the 16-day window are forecastable", () => {
    const r = splitWindow(["2026-12-03", "2026-12-18", "2026-12-19", "2027-02-01"], "2026-12-03");
    expect(r.inRange).toEqual(["2026-12-03", "2026-12-18"]); expect(r.outOfRange).toHaveLength(2);
  });
  it("rain detection", () => { expect(isRainy(0, 70)).toBe(true); expect(isRainy(61, null)).toBe(true); expect(isRainy(0, 10)).toBe(false); });
  it("rainy day produces indoor swap suggestions and applying one changes the trip", () => {
    const t = buildTrip(req({ startDate: "2026-12-10", days: 3, pace: "relaxed", interests: ["nature"] }));
    const fc = t.days.map((d) => ({ date: d.date!, tMax: 28, tMin: 22, precipProb: 85, code: 63, label: "Rain", rainy: true }));
    const s = suggestSwaps(t, fc);
    expect(s.length).toBeGreaterThan(0);
    const t2 = applySwap(t, s[0]);
    const act = t2.days.flatMap((d) => d.activities).find((a) => a.swappedFrom);
    expect(act?.indoor).toBe(true);
  });
  it("no forecast → no swaps", () => expect(suggestSwaps(buildTrip(req({ startDate: "2026-12-10" })), [])).toHaveLength(0));
});

describe("chat assistant edits structured data", () => {
  it("parses intents", () => {
    expect(parseIntent("Can you reduce my trip budget to ₹40,000?")).toMatchObject({ action: "set_budget", budget: 40000 });
    expect(parseIntent("Replace the beach visit with a wildlife experience.")).toMatchObject({ action: "replace_activity" });
    expect(parseIntent("Which day has the best weather?").action).toBe("best_weather");
    expect(parseIntent("Show me more activities near Munnar").action).toBe("nearby");
  });
  it("budget command updates request and totals", async () => {
    const t = buildTrip(req({ stay: "premium", transport: "flight" }));
    const r = await handleChat(t, "reduce my budget to ₹40,000");
    expect(r.changed).toBe(true); expect(r.trip.request.budget).toBe(40000);
    expect(computeBudget(r.trip).total).toBeLessThan(computeBudget(t).total);
  });
  it("replace beach with wildlife changes an activity", async () => {
    const t = buildTrip(req());
    const hasBeach = t.days.flatMap((d) => d.activities).some((a) => a.category === "Beach");
    const r = await handleChat(t, "replace the beach with wildlife");
    if (hasBeach) { expect(r.changed).toBe(true); expect(r.trip.days.flatMap((d) => d.activities).some((a) => a.swappedFrom)).toBe(true); }
    else expect(r.changed).toBe(false);
  });
  it("weather question without forecast does not invent data", async () => {
    const r = await handleChat(buildTrip(req()), "which day has the best weather?");
    expect(r.reply).toMatch(/don't have a forecast/); expect(r.changed).toBe(false);
  });
});
