"use client";
import { CloudSun, Droplets } from "lucide-react";
import { Alert, Button, Card, Skeleton } from "@/components/ui";
import type { WeatherResult } from "@/lib/weather/openMeteo";
import type { Swap } from "@/lib/weather/swaps";

export function WeatherPanel({ w, loading, swaps, onApply, onApplyAll, hasDates }: { w: WeatherResult | null; loading: boolean; swaps: Swap[]; onApply: (s: Swap) => void; onApplyAll: () => void; hasDates: boolean }) {
  return (
    <Card className="tg-weather p-5">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><CloudSun size={20} className="text-ocean-600" />Weather</h3>
      {loading && <div className="mt-3 grid grid-cols-3 gap-2"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>}
      {!loading && w && <>
        {w.current && <p className="mt-2 text-sm text-slate-700">Right now at the destination: <b>{w.current.temp}°C</b>, {w.current.label.toLowerCase()}. <span className="text-slate-500">(Current conditions, not a forecast for your dates.)</span></p>}
        {w.forecast.length > 0 && <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{w.forecast.map((d) => (
          <div key={d.date} className={`rounded-xl border p-3 text-sm ${d.rainy ? "border-ocean-100 bg-ocean-50" : "border-slate-200"}`}><p className="text-xs text-slate-500">{new Date(d.date + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</p><p className="font-semibold text-slate-900">{d.tMin}–{d.tMax}°C</p><p className="text-slate-600">{d.label}</p>{d.precipProb != null && <p className="flex items-center gap-1 text-xs text-ocean-700"><Droplets size={12} />{d.precipProb}% rain</p>}</div>))}</div>}
        {w.message && <Alert tone="blue" className="mt-3">{w.message}</Alert>}
        {w.forecastAvailable && swaps.length === 0 && <p className="mt-3 text-sm text-slate-600">No rain-risk days with outdoor plans that have an indoor alternative.</p>}
      </>}
      {!loading && !w && <Alert tone="blue" className="mt-3">{hasDates ? "Weather is loading or unavailable." : "Add travel dates (create a new plan with a departure date) to see a forecast. We never present climate averages as a forecast."}</Alert>}
      {swaps.length > 0 && <div className="mt-4"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-900">Weather-aware swaps</p><Button size="sm" onClick={onApplyAll}>Apply all</Button></div>
        <ul className="mt-2 space-y-2">{swaps.map((s) => <li key={s.activityId} className="rounded-xl border border-slate-200 p-3 text-sm"><p className="text-slate-700">{s.reason}</p><p className="mt-1 text-slate-900"><s className="text-slate-500">{s.fromName}</s> → <b>{s.toName}</b></p><Button size="sm" variant="outline" className="mt-2" onClick={() => onApply(s)}>Swap day {s.day}</Button></li>)}</ul></div>}
    </Card>
  );
}
