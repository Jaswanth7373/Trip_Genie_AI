"use client";
import { Bed, Bus, Car, Plane, TrainFront, Key } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import type { StayOption, TransportOption } from "@/lib/budget/engine";
import { cn, inr } from "@/lib/utils";
import type { Mode, Stay } from "@/lib/validation/schemas";

const ICON = { train: TrainFront, bus: Bus, flight: Plane, car: Car, rental: Key } as const;

export function StayTransport({ stays, transports, stay, mode, onStay, onMode }: { stays: StayOption[]; transports: TransportOption[]; stay: Stay; mode: Mode; onStay: (s: Stay) => void; onMode: (m: Mode) => void }) {
  const curStay = stays.find((s) => s.tier === stay)!, curTr = transports.find((t) => t.mode === mode)!;
  return (
    <div className="space-y-6">
      <section><h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><Bed size={20} className="text-brand-600" />Stay options <Badge tone="amber">category estimates</Badge></h3>
        <p className="mt-1 text-sm text-slate-600">Typical room-rate categories for the destination. We don&apos;t show specific hotels or live availability.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{stays.map((s) => (
          <button key={s.tier} onClick={() => onStay(s.tier)} aria-pressed={s.tier === stay} className="text-left"><Card className={cn("tg-option h-full p-4 transition-colors", s.tier === stay ? "border-brand-600 ring-2 ring-brand-600/20" : "hover:border-slate-300")}>
            <div className="flex items-center justify-between"><p className="font-semibold capitalize text-slate-900">{s.tier}</p>{s.tier === stay && <Badge tone="brand">Selected</Badge>}</div>
            <p className="mt-1 text-sm text-slate-700">≈ {inr(s.nightlyPerRoom)} / room / night · {s.rooms} room{s.rooms > 1 ? "s" : ""} × {s.nights} night{s.nights !== 1 ? "s" : ""}</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{inr(s.total)} total {s.tier !== stay && <span className={cn("font-normal", s.total > curStay.total ? "text-red-600" : "text-emerald-600")}>({s.total > curStay.total ? "+" : "−"}{inr(Math.abs(s.total - curStay.total))})</span>}</p>
            <p className="mt-2 text-xs text-slate-500">{s.amenities.join(" · ")}</p></Card></button>))}</div></section>
      <section><h3 className="text-lg font-semibold text-slate-900">Transport options <Badge tone="amber">fare estimates</Badge></h3>
        <p className="mt-1 text-sm text-slate-600">Round trip for the group plus local transport. No schedules or seat availability are shown.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{transports.map((t) => { const I = ICON[t.mode]; return (
          <button key={t.mode} disabled={!t.feasible} onClick={() => onMode(t.mode)} aria-pressed={t.mode === mode} className="text-left disabled:opacity-50"><Card className={cn("tg-option h-full p-4", t.mode === mode ? "border-brand-600 ring-2 ring-brand-600/20" : "hover:border-slate-300")}>
            <div className="flex items-center justify-between"><p className="flex items-center gap-2 font-semibold text-slate-900"><I size={16} />{t.label}</p>{t.mode === mode ? <Badge tone="brand">Selected</Badge> : !t.feasible && <Badge>Not practical</Badge>}</div>
            <p className="mt-1 text-sm font-semibold text-slate-900">{inr(t.total)} {t.mode !== mode && t.feasible && <span className={cn("font-normal", t.total > curTr.total ? "text-red-600" : "text-emerald-600")}>({t.total > curTr.total ? "+" : "−"}{inr(Math.abs(t.total - curTr.total))})</span>}</p>
            <p className="text-xs text-slate-500">≈ {t.hoursOneWay} h one way (rough)</p>
            <p className="mt-2 text-xs text-emerald-700">+ {t.pros.join("; ")}</p><p className="text-xs text-red-700">− {t.cons.join("; ")}</p></Card></button>); })}</div>
        <p className="mt-2 text-xs text-slate-500">{curTr.note}</p></section>
    </div>
  );
}
