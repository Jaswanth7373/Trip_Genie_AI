"use client";
import { useState } from "react";
import { Clock, HelpCircle, MapPin, Repeat, Sunrise, Sun, Sunset } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { explainActivity } from "@/lib/planner/generator";
import { cn, inr } from "@/lib/utils";
import type { Trip } from "@/lib/validation/schemas";

const SLOT = { morning: [Sunrise, "Morning"], afternoon: [Sun, "Afternoon"], evening: [Sunset, "Evening"] } as const;

export function Itinerary({ trip, selectedId, onSelect, travelers }: { trip: Trip; selectedId: string | null; onSelect: (id: string) => void; travelers: number }) {
  const [why, setWhy] = useState<string | null>(null);
  return (
    <ol className="tg-itinerary space-y-4">
      {trip.days.map((d) => (
        <li key={d.day}><Card className="overflow-hidden">
          <div className="tg-day-header flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3">
            <div><p className="font-semibold text-slate-900">Day {d.day}{d.date && <span className="font-normal text-slate-500"> · {new Date(d.date + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</span>}</p><p className="text-sm text-slate-600">{d.title}</p></div>
            <Badge tone="neutral">≈ {inr(d.activities.reduce((s, a) => s + a.costPerPerson, 0) * travelers)} activities (group)</Badge>
          </div>
          <ul className="divide-y divide-slate-100">{d.activities.map((a) => { const [I, lab] = SLOT[a.slot]; const sel = a.id === selectedId; const hasPin = a.lat != null;
            return (<li key={a.id} className={cn("tg-activity px-5 py-4 transition-colors", sel && "bg-ocean-50")}>
              <div className="flex gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><I size={18} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-slate-900">{a.name}</p><Badge tone="blue">{a.category}</Badge>{a.indoor && <Badge tone="neutral">Indoor</Badge>}{a.swappedFrom && <Badge tone="amber"><Repeat size={12} />Replaced {a.swappedFrom}</Badge>}</div>
                  <p className="mt-1 text-sm text-slate-600">{a.description}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500"><span>{lab}</span><span className="flex items-center gap-1"><Clock size={12} />{a.duration}</span><span className="flex items-center gap-1"><MapPin size={12} />{a.location}</span><span className="font-medium text-slate-700">{a.costPerPerson ? `≈ ${inr(a.costPerPerson)} per person` : "Free / included"}</span></p>
                  {a.note && <p className="mt-1 text-xs italic text-slate-500">{a.note}</p>}
                  <div className="mt-2 flex gap-3 text-xs font-semibold">
                    {hasPin && <button className="text-ocean-700 hover:underline" onClick={() => onSelect(a.id)}>Show on map</button>}
                    <button className="flex items-center gap-1 text-brand-700 hover:underline" aria-expanded={why === a.id} onClick={() => setWhy(why === a.id ? null : a.id)}><HelpCircle size={12} />Why this?</button>
                  </div>
                  {why === a.id && <p className="tg-rise mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">{explainActivity(a, trip.request)}</p>}
                </div>
              </div></li>); })}</ul>
        </Card></li>))}
    </ol>
  );
}
