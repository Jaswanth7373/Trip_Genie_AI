import { attractionsFor, getAttraction } from "@/data/attractions";
import { resolveDestination } from "@/lib/destinations/resolve";
import { toActivity } from "@/lib/planner/generator";
import type { DayWeather } from "@/lib/weather/openMeteo";
import type { Trip } from "@/lib/validation/schemas";

export interface Swap { day: number; activityId: string; fromName: string; toAttractionId: string; toName: string; reason: string }

export function suggestSwaps(trip: Trip, forecast: DayWeather[]): Swap[] {
  const used = new Set(trip.days.flatMap((d) => d.activities.map((a) => a.attractionId).filter(Boolean) as string[]));
  const pool = attractionsFor(trip.request.destinationId).filter((a) => a.indoor);
  const dest = resolveDestination(trip.request);
  const out: Swap[] = [];
  for (const d of trip.days) {
    const w = forecast.find((f) => f.date === d.date);
    if (!w?.rainy) continue;
    for (const act of d.activities) {
      if (act.indoor) continue;
      if (pool.length) {
        const area = getAttraction(act.attractionId ?? "")?.area;
        const alt = pool.filter((a) => !used.has(a.id)).sort((x, y) => Number(y.area === area) - Number(x.area === area))[0];
        if (!alt) continue;
        used.add(alt.id);
        out.push({ day: d.day, activityId: act.id, fromName: act.name, toAttractionId: alt.id, toName: alt.name, reason: `${w.label}${w.precipProb != null ? ` (${w.precipProb}% rain chance)` : ""} expected on day ${d.day}; ${alt.name} is an indoor alternative.` });
      } else {
        const customId = `custom-indoor-${d.day}-${act.slot}`;
        const toName = `Indoor museum, craft gallery & café in ${dest.name}`;
        out.push({ day: d.day, activityId: act.id, fromName: act.name, toAttractionId: customId, toName, reason: `${w.label}${w.precipProb != null ? ` (${w.precipProb}% rain chance)` : ""} expected on day ${d.day}; suggested an indoor alternative.` });
      }
    }
  }
  return out;
}

export function applySwap(trip: Trip, s: Swap): Trip {
  const alt = getAttraction(s.toAttractionId);
  const dest = resolveDestination(trip.request);
  return {
    ...trip,
    days: trip.days.map((d) =>
      d.day !== s.day
        ? d
        : {
            ...d,
            activities: d.activities.map((a) =>
              a.id !== s.activityId
                ? a
                : alt
                  ? { ...toActivity(alt, a.slot, d.day, s.reason), swappedFrom: a.name }
                  : { ...a, id: `${a.id}-indoor`, name: s.toName, description: `Indoor cultural and dining time in ${dest.name} to stay dry.`, category: "Culture", indoor: true, note: s.reason, swappedFrom: a.name },
            ),
          },
    ),
  };
}
export const applyAllSwaps = (trip: Trip, swaps: Swap[]) => swaps.reduce(applySwap, trip);
