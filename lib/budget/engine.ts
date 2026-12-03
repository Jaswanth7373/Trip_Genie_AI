import { RATES, ORIGINS, DEFAULT_ORIGIN, STAY_ROOM_BASE, FOOD_BASE, MISC_RATE, AMENITIES } from "@/data/transport";
import type { Destination } from "@/data/destinations";
import { resolveDestination } from "@/lib/destinations/resolve";
import { MODES, STAYS, type Mode, type Stay, type Trip, type TripRequest } from "@/lib/validation/schemas";

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function resolveOrigin(text: string) {
  const t = text.trim().toLowerCase();
  const hit = ORIGINS.find((o) => o.aliases.some((a) => t === a || t.includes(a)));
  return hit ? { ...hit, known: true } : { ...ORIGINS.find((o) => o.name === DEFAULT_ORIGIN)!, known: false };
}

export interface TransportOption {
  mode: Mode; label: string; feasible: boolean; groupTravelCost: number; localCost: number; total: number;
  hoursOneWay: number; pros: string[]; cons: string[]; note: string;
}

export function transportOptions(req: TripRequest, dest: Destination): TransportOption[] {
  const o = resolveOrigin(req.origin);
  const air = Math.max(haversineKm(o, dest), 20);
  const road = air * RATES.roadFactor;
  const t = req.travelers, vehicles = Math.ceil(t / RATES.vehicleSeats);
  const localFull = dest.localDaily * vehicles * req.days;
  const mk = (mode: Mode, label: string, feasible: boolean, travel: number, local: number, hours: number, pros: string[], cons: string[]): TransportOption => ({
    mode, label, feasible, groupTravelCost: Math.round(travel), localCost: Math.round(local), total: Math.round(travel + local),
    hoursOneWay: Math.round(hours * 10) / 10, pros, cons,
    note: o.known ? "Estimate from straight-line distance × road factor; not a live fare." : `Origin "${req.origin}" not in our city list; distances assume ${DEFAULT_ORIGIN}. Estimate only.`,
  });
  const bus = Math.max(road * RATES.busPerKm, RATES.busMin) * 2 * t;
  const train = Math.max(road * RATES.trainPerKm, RATES.trainMin) * 2 * t;
  const flight = (Math.max(air * RATES.flightPerKm, RATES.flightMin) + RATES.flightAirportTransferPP) * 2 * t;
  const cab = road * RATES.cabPerKm * 2 * vehicles;
  const rental = RATES.rentalPerDay * req.days * vehicles + road * 2 * RATES.rentalFuelPerKm * vehicles;
  return [
    mk("train", "Train", road > 40, train, localFull, road / 55, ["Usually the best value for long routes", "Comfortable for families"], ["Seats must be booked early", "Slower than flying"]),
    mk("bus", "Bus", road <= 1200, bus, localFull, road / 45, ["Cheapest for short and medium routes", "Frequent departures"], ["Long journey time", "Less comfortable"]),
    mk("flight", "Flight", road >= 400, flight, localFull, 1.5 + air / 700, ["Fastest for long distances"], ["Highest cost", "Airport transfers add time"]),
    mk("car", "Car with driver", road <= 1100, cab, localFull * 0.5, road / 50, ["Door-to-door", "Flexible stops"], ["Higher cost for small groups"]),
    mk("rental", "Self-drive rental", road <= 1100, rental, localFull * 0.4, road / 50, ["Full freedom", "Cost shared across the group"], ["You drive", "Fuel and tolls vary"]),
  ];
}

export function resolveMode(req: TripRequest, opts: TransportOption[]): { mode: Mode; note?: string } {
  const feasible = opts.filter((o) => o.feasible);
  const cheapest = [...feasible].sort((a, b) => a.total - b.total)[0] ?? opts[0];
  if (req.transport === "flexible") return { mode: cheapest.mode };
  const pref = opts.find((o) => o.mode === req.transport)!;
  if (pref.feasible) return { mode: pref.mode };
  return { mode: cheapest.mode, note: `${pref.label} isn't practical for this distance, so ${cheapest.label} was used instead.` };
}

export interface StayOption { tier: Stay; rooms: number; nightlyPerRoom: number; nights: number; total: number; amenities: readonly string[]; location: string }
const OCC: Record<TripRequest["companion"], number> = { solo: 1, couple: 2, friends: 3, family: 3, corporate: 1 };
export function stayOptions(req: TripRequest, dest: Destination): StayOption[] {
  const rooms = Math.ceil(req.travelers / OCC[req.companion]);
  const nights = Math.max(req.days - 1, 0);
  return STAYS.map((tier) => {
    const nightly = Math.round((STAY_ROOM_BASE[tier] * dest.costIndex) / 50) * 50;
    return { tier, rooms, nightlyPerRoom: nightly, nights, total: nightly * rooms * nights, amenities: AMENITIES[tier], location: `Typical ${tier} category property in ${dest.name} (category estimate, no specific hotel or availability)` };
  });
}

export interface BudgetResult {
  breakdown: { transportation: number; accommodation: number; food: number; activities: number; miscellaneous: number };
  total: number; budget: number; remaining: number; utilizationPct: number; overBy: number;
  perPerson: number; perDay: number; perPersonPerDay: number;
  status: "under" | "near" | "over"; top: { key: string; amount: number }[];
}

export function computeBudget(trip: Trip): BudgetResult {
  const req = trip.request, dest = resolveDestination(req);
  const tr = transportOptions(req, dest).find((o) => o.mode === trip.transportMode)!;
  const stay = stayOptions(req, dest).find((s) => s.tier === trip.stayTier)!;
  const food = Math.round(FOOD_BASE[trip.stayTier] * dest.costIndex * req.travelers * req.days);
  const activities = Math.round(trip.days.reduce((s, d) => s + d.activities.reduce((x, a) => x + a.costPerPerson, 0), 0) * req.travelers);
  const base = tr.total + stay.total + food + activities;
  const misc = Math.round(base * MISC_RATE);
  const breakdown = { transportation: tr.total, accommodation: stay.total, food, activities, miscellaneous: misc };
  const total = base + misc;
  const utilizationPct = Math.round((total / req.budget) * 1000) / 10;
  return {
    breakdown, total, budget: req.budget, remaining: req.budget - total, utilizationPct, overBy: Math.max(total - req.budget, 0),
    perPerson: Math.round(total / req.travelers), perDay: Math.round(total / req.days), perPersonPerDay: Math.round(total / req.travelers / req.days),
    status: total > req.budget ? "over" : utilizationPct >= 90 ? "near" : "under",
    top: Object.entries(breakdown).map(([key, amount]) => ({ key, amount })).sort((a, b) => b.amount - a.amount),
  };
}
export { MODES };
