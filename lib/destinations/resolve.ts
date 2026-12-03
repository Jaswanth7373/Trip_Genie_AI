import { getDestination, type Destination } from "@/data/destinations";
import type { CustomDestination, TripRequest } from "@/lib/validation/schemas";

export type ResolvedDestination = Destination & {
  isCustom?: boolean;
  imageUrl?: string;
};

export function slugifyDestination(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug ? `custom-${slug}` : "custom-place";
}

function titleizeId(id: string): string {
  return id
    .replace(/^custom-/, "")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function makeCustomDestination(
  name: string,
  opts: { state?: string; lat?: number; lng?: number; imageUrl?: string; tagline?: string } = {},
): CustomDestination {
  const clean = name.trim();
  return {
    id: slugifyDestination(clean),
    name: clean,
    state: opts.state?.trim() || "Custom location",
    lat: opts.lat ?? 21.1458,
    lng: opts.lng ?? 79.0882,
    tagline: opts.tagline ?? `Custom itinerary for ${clean}`,
    imageUrl: opts.imageUrl,
  };
}

export const isCuratedDestination = (id: string) => Boolean(getDestination(id));

export function resolveDestination(
  input: string | Pick<TripRequest, "destinationId" | "customDestination">,
): ResolvedDestination {
  const id = typeof input === "string" ? input : input.destinationId;
  const curated = getDestination(id);
  if (curated) return curated;

  const custom = typeof input === "string" ? undefined : input.customDestination;
  const name = custom?.name || titleizeId(id) || "Custom Destination";
  const state = custom?.state || "Custom location";
  return {
    id,
    name,
    state,
    lat: custom?.lat ?? 21.1458,
    lng: custom?.lng ?? 79.0882,
    tagline: custom?.tagline || `Tailored trip to ${name}`,
    description: `Custom destination itinerary for ${name}${state !== "Custom location" ? `, ${state}` : ""}.`,
    imageKeywords: name.toLowerCase(),
    bestMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    bestSeason: "Year-round",
    budgetPerPersonPerDay: { min: 1500, max: 6000 },
    idealDays: [2, 5],
    category: ["Custom", "Explore"],
    companions: ["solo", "couple", "family", "friends", "corporate"],
    interests: ["culture", "historical", "food", "nature", "photography"],
    accessibility: 0.65,
    costIndex: 1.0,
    localDaily: 750,
    aliases: [name.toLowerCase()],
    isCustom: true,
    imageUrl: custom?.imageUrl,
  };
}
