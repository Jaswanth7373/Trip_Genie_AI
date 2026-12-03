"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { DESTINATIONS } from "@/data/destinations";
import { attractionsFor } from "@/data/attractions";
import { Badge, Button, Card, Empty, Img } from "@/components/ui";
import { destImage, destMedia } from "@/lib/images";
import { COMPANIONS } from "@/lib/validation/schemas";
import { inr } from "@/lib/utils";

const CATS = [...new Set(DESTINATIONS.flatMap((d) => d.category))].sort();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const sel = "rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";

export function DestinationExplorer() {
  const [q, setQ] = useState(""), [cat, setCat] = useState(""), [comp, setComp] = useState(""), [month, setMonth] = useState(""), [maxB, setMaxB] = useState(6000);
  const list = useMemo(() => DESTINATIONS.filter((d) => {
    const hay = `${d.name} ${d.state} ${d.tagline} ${d.interests.join(" ")} ${attractionsFor(d.id).map((a) => a.name).join(" ")}`.toLowerCase();
    return (!q || hay.includes(q.toLowerCase())) && (!cat || d.category.includes(cat)) && (!comp || d.companions.includes(comp as never)) && (!month || d.bestMonths.includes(Number(month))) && d.budgetPerPersonPerDay.min <= maxB;
  }), [q, cat, comp, month, maxB]);
  const hasFilters = !!(q || cat || comp || month || maxB < 6000);
  return (
    <>
      <Card className="tg-filter flex flex-wrap items-end gap-3 p-5">
        <div className="relative min-w-0 basis-full flex-1 sm:min-w-60"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input aria-label="Search destinations" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search places, attractions, interests…" className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm" /></div>
        <select aria-label="Category" className={sel} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Companion" className={sel} value={comp} onChange={(e) => setComp(e.target.value)}><option value="">Any companion</option>{COMPANIONS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select aria-label="Best month" className={sel} value={month} onChange={(e) => setMonth(e.target.value)}><option value="">Any month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>Best in {m}</option>)}</select>
        <label className="text-sm text-slate-700">Min budget ≤ {inr(maxB)}/person/day<input type="range" min={1000} max={6000} step={250} value={maxB} onChange={(e) => setMaxB(Number(e.target.value))} className="block w-44 accent-brand-600" /></label>
        <Button variant="ghost" disabled={!hasFilters} onClick={() => { setQ(""); setCat(""); setComp(""); setMonth(""); setMaxB(6000); }}>Reset</Button>
      </Card>
      <p className="mt-4 text-sm text-slate-600">{list.length} destination{list.length !== 1 && "s"}. Budgets are curated estimates, not current market prices.</p>
      {!list.length ? <div className="mt-6"><Empty title="No curated destinations match" action={q.trim().length >= 2 ? <Link href={`/planner?custom=${encodeURIComponent(q.trim())}`}><Button>Plan a custom trip to &ldquo;{q.trim()}&rdquo; <ArrowRight size={15} /></Button></Link> : undefined}>Try removing a filter, or plan a custom trip to any location in the planner.</Empty></div> : (
        <div className="tg-stagger mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((d) => {
          const media = destMedia(d);
          return (
            <Card key={d.id} className="tg-destination-card flex flex-col overflow-hidden">
              <div className="tg-destination-media h-52 w-full">
                <Img src={destImage(d)} alt={media?.alt ?? d.name} className="tg-destination-image" />
                <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">{d.state}</span>
                {media && <span className="absolute bottom-2.5 left-3.5 z-10 text-[11px] font-medium text-white/90">{media.caption}</span>}
              </div>
              <div className="flex flex-1 flex-col p-5"><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold text-slate-900">{d.name}</h2><span className="text-xs text-slate-500">{d.state}</span></div>
                <p className="mt-1 text-sm text-slate-600">{d.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{d.category.map((c) => <Badge key={c} tone="blue">{c}</Badge>)}<Badge tone="brand">Best {d.bestSeason}</Badge></div>
                <p className="mt-3 text-sm text-slate-700">≈ {inr(d.budgetPerPersonPerDay.min)}–{inr(d.budgetPerPersonPerDay.max)} / person / day · {d.idealDays[0]}–{d.idealDays[1]} days ideal</p>
                <p className="mt-1 text-xs text-slate-500">Suits: {d.companions.join(", ")}</p>
                <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-ocean-700">Popular attractions ({attractionsFor(d.id).length})</summary><ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">{attractionsFor(d.id).map((a) => <li key={a.id}>{a.name}</li>)}</ul></details>
                <Link href={`/planner?dest=${d.id}`} className="mt-auto pt-4"><Button className="w-full">Plan a trip to {d.name} <ArrowRight size={15} className="tg-card-arrow" /></Button></Link></div></Card>
          );
        })}</div>)}
    </>
  );
}
