import { TripSchema, type Trip } from "@/lib/validation/schemas";
const KEY = "tripgenie:trips:v1";

function read(): Trip[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return (Array.isArray(raw) ? raw : []).map((t) => TripSchema.safeParse(t)).filter((r) => r.success).map((r) => r.data!);
  } catch { return []; }
}
export const listTrips = () => read().sort((a, b) => b.createdAt - a.createdAt);
export const getTrip = (id: string) => read().find((t) => t.id === id);
export function saveTrip(t: Trip) {
  try { const all = read().filter((x) => x.id !== t.id); localStorage.setItem(KEY, JSON.stringify([t, ...all])); return true; } catch { return false; }
}
export function deleteTrip(id: string) { try { localStorage.setItem(KEY, JSON.stringify(read().filter((t) => t.id !== id))); } catch { /* ignore */ } }
