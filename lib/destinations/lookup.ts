export interface PlaceMatch {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  imageUrl?: string;
}

interface OpenMeteoGeoResult {
  name: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
}

const placeCache = new Map<string, { at: number; results: PlaceMatch[] }>();
const imageCache = new Map<string, { at: number; url?: string }>();
const CACHE_TTL = 10 * 60 * 1000;

export async function lookupPlaceImage(name: string): Promise<string | undefined> {
  const key = name.trim().toLowerCase();
  const hit = imageCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.url;
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(name)}&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=1200&format=json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "TripGenieAI/1.0 (https://github.com/tripgenie-ai)" },
      signal: AbortSignal.timeout(2000),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { query?: { pages?: Record<string, { thumbnail?: { source?: string } }> } };
    const pages = Object.values(data.query?.pages ?? {});
    const src = pages[0]?.thumbnail?.source;
    const valid = src && src.startsWith("https://") ? src : undefined;
    imageCache.set(key, { at: Date.now(), url: valid });
    return valid;
  } catch {
    return undefined;
  }
}

export async function lookupPlaces(query: string, includeTopImage = false): Promise<PlaceMatch[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const key = `${q.toLowerCase()}:${includeTopImage ? "1" : "0"}`;
  const hit = placeCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.results;

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
    const geoPromise = fetch(url, { signal: AbortSignal.timeout(2200), next: { revalidate: 3600 } });
    const imgPromise = includeTopImage ? lookupPlaceImage(q) : Promise.resolve(undefined);

    const [res, prefetchedImg] = await Promise.all([geoPromise, imgPromise]);
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: OpenMeteoGeoResult[] };
    const raw = data.results ?? [];
    const sorted = [...raw].sort((a, b) => Number(b.country_code === "IN") - Number(a.country_code === "IN"));
    const mapped: PlaceMatch[] = sorted.map((r) => ({
      name: r.name,
      state: [r.admin1, r.country].filter(Boolean).join(", ") || "Custom location",
      country: r.country ?? "",
      lat: r.latitude,
      lng: r.longitude,
    }));
    if (includeTopImage && mapped[0]) {
      mapped[0].imageUrl = prefetchedImg ?? (mapped[0].name.toLowerCase() !== q.toLowerCase() ? await lookupPlaceImage(mapped[0].name) : undefined);
    }
    placeCache.set(key, { at: Date.now(), results: mapped });
    return mapped;
  } catch {
    return [];
  }
}
