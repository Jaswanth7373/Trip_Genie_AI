export interface DayWeather { date: string; tMax: number; tMin: number; precipProb: number | null; code: number; label: string; rainy: boolean }
export interface WeatherResult {
  current?: { temp: number; label: string };
  forecast: DayWeather[]; forecastAvailable: boolean; message?: string; source: "open-meteo";
}

export const FORECAST_DAYS = 16; // Open-Meteo forecast horizon used here

export function wmoLabel(c: number): string {
  if (c === 0) return "Clear sky"; if (c <= 2) return "Partly cloudy"; if (c === 3) return "Overcast";
  if (c === 45 || c === 48) return "Fog"; if (c >= 51 && c <= 57) return "Drizzle"; if (c >= 61 && c <= 67) return "Rain";
  if (c >= 71 && c <= 77) return "Snow"; if (c >= 80 && c <= 82) return "Rain showers"; if (c >= 95) return "Thunderstorm"; return "Mixed";
}
export const isRainy = (code: number, prob: number | null) => (prob ?? 0) >= 60 || (code >= 51 && code <= 67) || (code >= 80 && code <= 99);

/** Which trip dates fall inside the forecast window [today, today+15]. */
export function splitWindow(dates: string[], todayISO: string) {
  const t = Date.parse(todayISO + "T00:00:00Z"), end = t + (FORECAST_DAYS - 1) * 86400000;
  const inRange = dates.filter((d) => { const x = Date.parse(d + "T00:00:00Z"); return x >= t && x <= end; });
  return { inRange, outOfRange: dates.filter((d) => !inRange.includes(d)) };
}

const weatherCache = new Map<string, { at: number; data: WeatherResult }>();
const WEATHER_TTL = 10 * 60 * 1000;

export async function fetchWeather(lat: number, lng: number, dates: string[], todayISO: string): Promise<WeatherResult> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}:${dates.join(",")}:${todayISO}`;
  const hit = weatherCache.get(key);
  if (hit && Date.now() - hit.at < WEATHER_TTL) return hit.data;

  const { inRange, outOfRange } = splitWindow(dates, todayISO);
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=${FORECAST_DAYS}`;
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 4000);
    const res = await fetch(url, { signal: ctl.signal }); clearTimeout(to);
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const j = await res.json();
    const current = j.current ? { temp: Math.round(j.current.temperature_2m), label: wmoLabel(j.current.weather_code) } : undefined;
    const all: DayWeather[] = (j.daily?.time ?? []).map((date: string, i: number) => {
      const code = j.daily.weather_code[i], prob = j.daily.precipitation_probability_max?.[i] ?? null;
      return { date, tMax: Math.round(j.daily.temperature_2m_max[i]), tMin: Math.round(j.daily.temperature_2m_min[i]), precipProb: prob, code, label: wmoLabel(code), rainy: isRainy(code, prob) };
    });
    const forecast = all.filter((d) => inRange.includes(d.date));
    let message: string | undefined;
    if (!dates.length) message = "Add travel dates to see a day-by-day forecast.";
    else if (!forecast.length) message = "Forecast unavailable for these dates (Open-Meteo only forecasts about 16 days ahead). Current conditions are shown for reference; they are not a forecast for your trip.";
    else if (outOfRange.length) message = `Forecast shown for ${forecast.length} of ${dates.length} days; the rest are outside the forecast range.`;
    const out: WeatherResult = { current, forecast, forecastAvailable: forecast.length > 0, message, source: "open-meteo" };
    weatherCache.set(key, { at: Date.now(), data: out });
    return out;
  } catch {
    return { forecast: [], forecastAvailable: false, message: "Weather service is unavailable right now. Your plan still works; check a weather app before you travel.", source: "open-meteo" };
  }
}
