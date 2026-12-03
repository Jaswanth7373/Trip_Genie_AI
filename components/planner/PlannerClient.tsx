"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Sparkles, Wand2 } from "lucide-react";
import { DESTINATIONS } from "@/data/destinations";
import { ORIGINS } from "@/data/transport";
import { DestinationPicker } from "@/components/planner/DestinationPicker";
import { Alert, Badge, Button, Card, Img, Spinner } from "@/components/ui";
import { type PlaceMatch } from "@/lib/destinations/lookup";
import { makeCustomDestination, resolveDestination } from "@/lib/destinations/resolve";
import { destImage, destMedia } from "@/lib/images";
import { DEFAULT_WEIGHTS, WEIGHT_LABELS, scoreDestinations, type Weights } from "@/lib/recommendations/scoring";
import { saveTrip } from "@/lib/storage";
import { cn, inr, todayISO } from "@/lib/utils";
import { COMPANIONS, FOODS, INTERESTS, PACES, STAYS, TRANSPORT_PREFS, TripRequestSchema, TripSchema, type Companion, type CustomDestination, type Interest, type ParsedRequest } from "@/lib/validation/schemas";

interface Form { origin: string; destinationId: string; customDestination?: CustomDestination; startDate: string; days: string; travelers: string; companion: Companion; budget: string; interests: Interest[]; stay: (typeof STAYS)[number]; transport: (typeof TRANSPORT_PREFS)[number]; pace: (typeof PACES)[number]; food: (typeof FOODS)[number]; special: string; accessibility: boolean }
const INIT: Form = { origin: "", destinationId: "", customDestination: undefined, startDate: "", days: "", travelers: "", companion: "family", budget: "", interests: [], stay: "standard", transport: "flexible", pace: "balanced", food: "any", special: "", accessibility: false };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const input = "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

function Field({ label, error, hint, children, flag, asGroup }: { label: string; error?: string; hint?: string; children: ReactNode; flag?: boolean; asGroup?: boolean }) {
  const Tag = asGroup ? "div" : "label";
  return <Tag className="block"><span className={cn("mb-1.5 block text-sm font-medium text-slate-800", flag && "text-amber-700")}>{label}{flag && " (needed)"}</span>{children}{hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}{error && <span role="alert" className="mt-1 block text-xs font-medium text-red-600">{error}</span>}</Tag>;
}
function Chips<T extends string>({ value, options, onChange, multi }: { value: T | T[]; options: readonly T[]; onChange: (v: T) => void; multi?: boolean }) {
  return <div className="flex flex-wrap gap-2" role={multi ? "group" : "radiogroup"}>{options.map((o) => { const on = Array.isArray(value) ? value.includes(o) : value === o; return <button type="button" key={o} aria-pressed={on} onClick={() => onChange(o)} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors", on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50")}>{cap(o)}</button>; })}</div>;
}

export function PlannerClient() {
  const router = useRouter(), sp = useSearchParams();
  const [f, setF] = useState<Form>(INIT);
  const [nl, setNl] = useState("");
  const [parsing, setParsing] = useState(false), [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "blue" | "amber" | "red" | "green"; text: string } | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [showRank, setShowRank] = useState(false);
  const ran = useRef(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  function apply(p: ParsedRequest) {
    setF((o) => ({
      ...o,
      origin: p.origin ?? o.origin,
      destinationId: p.destinationId ?? o.destinationId,
      customDestination: p.destinationId ? (p.customDestination ?? (DESTINATIONS.some((d) => d.id === p.destinationId) ? undefined : o.customDestination)) : o.customDestination,
      startDate: p.startDate ?? o.startDate,
      days: p.days ? String(p.days) : o.days,
      travelers: p.travelers ? String(p.travelers) : o.travelers,
      companion: p.companion ?? (p.travelers === 1 ? "solo" : o.companion),
      budget: p.budget ? String(Math.round(p.budget)) : o.budget,
      interests: p.interests?.length ? p.interests : o.interests,
      stay: p.stay ?? o.stay,
      transport: p.transport ?? o.transport,
      pace: p.pace ?? o.pace,
      food: p.food ?? o.food,
      special: p.special ?? o.special,
    }));
  }
  async function understand(text: string) {
    if (text.trim().length < 3) { setMsg({ tone: "amber", text: "Write a few words about your trip first." }); return; }
    setParsing(true); setMsg(null);
    try {
      const r = await fetch("/api/ai/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Could not read that");
      apply(j.parsed);
      const miss: { key: string; question: string }[] = j.missing;
      setMissing(miss.map((m) => m.key));
      setMsg(miss.length ? { tone: "amber", text: `Got it. I still need: ${miss.map((m) => m.question).join(" ")}` } : { tone: "green", text: `Details filled in (${j.source === "rules" ? "rule-based" : "Groq AI"} extraction). Review below and generate your plan.` });
      if (miss.some((m) => m.key === "destinationId")) setShowRank(true);
    } catch (e) { setMsg({ tone: "red", text: (e as Error).message }); } finally { setParsing(false); }
  }
  useEffect(() => {
    router.prefetch("/trips");
    if (ran.current) return; ran.current = true;
    const d = sp.get("dest"), q = sp.get("q"), custom = sp.get("custom");
    if (d && DESTINATIONS.some((x) => x.id === d)) set("destinationId", d);
    else if (custom?.trim()) {
      const base = makeCustomDestination(custom.trim());
      setF((p) => ({ ...p, destinationId: base.id, customDestination: base }));
      void fetch(`/api/destinations/lookup?q=${encodeURIComponent(custom.trim())}&image=1`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { results?: PlaceMatch[] } | null) => {
          const top = j?.results?.[0];
          if (!top) return;
          const enriched = makeCustomDestination(top.name, { state: top.state, lat: top.lat, lng: top.lng, imageUrl: top.imageUrl });
          setF((p) => (p.destinationId === base.id ? { ...p, customDestination: { ...enriched, id: base.id } } : p));
        })
        .catch(() => undefined);
    }
    if (q) { setNl(q); void understand(q); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ranked = useMemo(() => {
    const days = Number(f.days), travelers = Number(f.travelers), budget = Number(f.budget);
    if (!(days > 0 && travelers > 0 && budget > 0)) return null;
    return scoreDestinations({ budget, travelers, days, interests: f.interests, companion: f.companion, startDate: f.startDate || undefined, accessibility: f.accessibility }, weights).slice(0, 3);
  }, [f.days, f.travelers, f.budget, f.interests, f.companion, f.startDate, f.accessibility, weights]);

  async function submit() {
    setMsg(null);
    const cand = {
      origin: f.origin.trim() || "Bengaluru",
      originAssumed: !f.origin.trim(),
      destinationId: f.destinationId,
      customDestination: f.customDestination,
      startDate: f.startDate || undefined,
      days: Number(f.days),
      travelers: Number(f.travelers),
      companion: f.companion,
      budget: Number(f.budget),
      interests: f.interests,
      stay: f.stay,
      transport: f.transport,
      pace: f.pace,
      food: f.food,
      special: f.special.trim() || undefined,
      accessibility: f.accessibility,
    };
    const v = TripRequestSchema.safeParse(cand);
    if (!v.success) {
      const e: Record<string, string> = {};
      v.error.issues.forEach((i) => { const k = String(i.path[0]); const nan = Number.isNaN((cand as Record<string, unknown>)[k]); e[k] ??= nan ? "Required" : i.message; });
      setErrors(e); setMsg({ tone: "amber", text: "Please complete the highlighted fields. I only need what's missing." }); return;
    }
    setErrors({}); setBusy(true);
    try {
      const r = await fetch("/api/ai/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ request: v.data }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Planning failed");
      const trip = TripSchema.parse({ ...j.trip, notes: [...(j.warnings ?? []), ...j.trip.notes] });
      saveTrip(trip); router.push(`/trips/${trip.id}`);
    } catch (e) { setMsg({ tone: "red", text: `${(e as Error).message}. Your inputs are kept, so you can try again.` }); setBusy(false); }
  }

  const resolved = f.destinationId ? resolveDestination({ destinationId: f.destinationId, customDestination: f.customDestination }) : null;
  const postcardImg = resolved ? (destImage(resolved) || destImage("munnar")) : destImage("munnar");
  const postcardMedia = resolved ? destMedia(resolved) : destMedia("munnar");

  return (
    <div className="tg-page tg-planner mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="tg-eyebrow">YOUR JOURNEY / THE DETAILS</p><h1 className="tg-page-title text-3xl font-bold text-slate-900">Plan your trip</h1>
      <p className="mt-2 text-slate-600">Describe it in your own words, pick from our 12 curated destinations, or type any location you want.</p>

      <div className="tg-planner-grid"><div className="min-w-0"><Card className={cn("tg-ai-intake mt-6 p-5 sm:p-7", parsing && "tg-ai-busy")}>
        <label htmlFor="nl" className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Sparkles size={16} className="text-brand-600" />Describe your trip</label>
        <textarea id="nl" rows={3} value={nl} onChange={(e) => setNl(e.target.value)} placeholder="e.g. Plan a 5-day family trip to Kerala or Udaipur for 4 under ₹50,000. We like beaches, nature and culture." className={cn(input, "mt-2")} />
        <div className="mt-3 flex flex-wrap items-center gap-2"><Button onClick={() => understand(nl)} disabled={parsing}>{parsing ? <Spinner /> : <Wand2 size={16} />}Fill the form from this</Button></div>
        {msg && <Alert tone={msg.tone} className="mt-3">{msg.text}</Alert>}
      </Card>

      <Card className="mt-6 space-y-6 p-5 sm:p-7">
        <div><p className="tg-eyebrow">01 / TRIP ESSENTIALS</p><h2 className="tg-form-heading">Where are we going?</h2></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Starting from" hint="Used for transport estimates. Defaults to Bengaluru if blank." error={errors.origin}>
            <input className={input} list="origins" value={f.origin} onChange={(e) => set("origin", e.target.value)} placeholder="e.g. Bengaluru" /><datalist id="origins">{ORIGINS.map((o) => <option key={o.name} value={o.name} />)}</datalist></Field>
          <Field asGroup label="Destination" hint="Choose a curated spot or type any place to add it." error={errors.destinationId} flag={missing.includes("destinationId") && !f.destinationId}>
            <DestinationPicker
              destinationId={f.destinationId}
              customDestination={f.customDestination}
              inputClassName={input}
              onSelect={(id, custom) => {
                setF((p) => ({ ...p, destinationId: id, customDestination: custom }));
                if (id) setErrors((e) => ({ ...e, destinationId: "" }));
              }}
            />
          </Field>
          <Field label="Departure date" hint="Optional. Needed for weather and season checks." error={errors.startDate}><input type="date" min={todayISO()} className={input} value={f.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
          <Field label="Duration (days)" error={errors.days} flag={missing.includes("days") && !f.days}><input type="number" min={1} max={14} className={input} value={f.days} onChange={(e) => set("days", e.target.value)} placeholder="e.g. 5" /></Field>
          <Field label="Travelers" error={errors.travelers} flag={missing.includes("travelers") && !f.travelers}><input type="number" min={1} max={20} className={input} value={f.travelers} onChange={(e) => set("travelers", e.target.value)} placeholder="e.g. 4" /></Field>
          <Field label="Total budget (₹)" error={errors.budget} flag={missing.includes("budget") && !f.budget} hint={f.budget && f.travelers ? `≈ ${inr(Number(f.budget) / Number(f.travelers))} per person` : undefined}><input type="number" min={1000} step={500} className={input} value={f.budget} onChange={(e) => set("budget", e.target.value)} placeholder="e.g. 50000" /></Field>
        </div>
        <div className="tg-form-divider"><p className="tg-eyebrow">02 / YOUR TRAVEL STYLE</p><h2 className="tg-form-heading">Make it personal.</h2></div>
        <Field asGroup label="Travelling as"><Chips value={f.companion} options={COMPANIONS} onChange={(v) => set("companion", v)} /></Field>
        <Field asGroup label="Interests"><Chips multi value={f.interests} options={INTERESTS} onChange={(v) => set("interests", f.interests.includes(v) ? f.interests.filter((x) => x !== v) : [...f.interests, v])} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field asGroup label="Accommodation"><Chips value={f.stay} options={STAYS} onChange={(v) => set("stay", v)} /></Field>
          <Field asGroup label="Travel pace"><Chips value={f.pace} options={PACES} onChange={(v) => set("pace", v)} /></Field>
          <Field label="Transport to destination"><select className={input} value={f.transport} onChange={(e) => set("transport", e.target.value as Form["transport"])}>{TRANSPORT_PREFS.map((t) => <option key={t} value={t}>{t === "rental" ? "Rental vehicle (self-drive)" : cap(t)}</option>)}</select></Field>
          <Field label="Food preference"><select className={input} value={f.food} onChange={(e) => set("food", e.target.value as Form["food"])}>{FOODS.map((t) => <option key={t} value={t}>{cap(t)}</option>)}</select></Field>
        </div>
        <Field label="Special requirements" hint="Optional, e.g. travelling with a toddler"><input className={input} maxLength={300} value={f.special} onChange={(e) => set("special", e.target.value)} /></Field>
        <label className="flex items-center gap-3 text-sm text-slate-800"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.accessibility} onChange={(e) => set("accessibility", e.target.checked)} />Needs step-free / low-effort activities (accessibility)</label>

        <div className="tg-form-actions flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
          <Button size="lg" onClick={submit} disabled={busy}>{busy ? <><Spinner />Planning your trip…</> : "Generate my plan"}</Button>
          <Button variant="outline" size="lg" onClick={() => setShowRank(!showRank)}>{showRank ? "Hide" : "Help me choose a destination"}</Button>
        </div>
      </Card>

      {showRank && (
        <Card className="mt-6 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold text-slate-900">Top destinations for you</h2><Badge tone="amber">Heuristic score, not a validated prediction</Badge></div>
          {!ranked ? <p className="mt-3 text-sm text-slate-600">Enter days, travelers and budget to rank destinations.</p> : (
            <div className="mt-4 grid gap-4 md:grid-cols-3">{ranked.map((s, i) => (
              <div key={s.dest.id} className="flex flex-col rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between"><p className="font-semibold text-slate-900">{i + 1}. {s.dest.name}</p><Badge tone="brand">{s.score}/100</Badge></div>
                <ul className="mt-2 flex-1 space-y-1.5 text-xs text-slate-600">{s.reasons.map((r) => <li key={r} className="flex gap-1.5"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600" />{r}</li>)}</ul>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => { setF((p) => ({ ...p, destinationId: s.dest.id, customDestination: undefined })); setErrors({}); }}>{f.destinationId === s.dest.id ? "Selected" : "Choose"}</Button></div>))}</div>)}
          <details className="mt-5"><summary className="cursor-pointer text-sm font-medium text-ocean-700">Adjust scoring weights</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">{(Object.keys(weights) as (keyof Weights)[]).map((k) => (
              <label key={k} className="text-sm text-slate-700">{WEIGHT_LABELS[k]}: {Math.round(weights[k] * 100)}%<input type="range" min={0} max={100} value={Math.round(weights[k] * 100)} onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) / 100 })} className="mt-1 w-full accent-brand-600" /></label>))}</div>
            <p className="mt-2 text-xs text-slate-500">Weights are normalised automatically. <button className="underline" onClick={() => setWeights(DEFAULT_WEIGHTS)}>Reset</button></p></details>
        </Card>)}
    </div><aside className="tg-planner-aside">
        <div className="tg-planner-postcard">
          <Img src={postcardImg} alt={postcardMedia?.alt ?? "Terraced green tea estates in Munnar"} />
          <div>
            <p className="tg-eyebrow">{resolved ? `${resolved.state} · ${resolved.isCustom ? "CUSTOM DESTINATION" : `BEST ${resolved.bestSeason}`}` : "THE WORLD IS WAITING"}</p>
            <h2>{resolved ? <>{resolved.name},<br /> {resolved.tagline}</> : <>Good journeys<br /> begin with a little<br /> curiosity.</>}</h2>
          </div>
        </div>
      <Card className="p-6"><p className="tg-eyebrow">YOUR TRIP AT A GLANCE</p><dl className="tg-summary-list"><div><dt>Destination</dt><dd>{resolved?.name || "Not selected"}</dd></div><div><dt>Duration</dt><dd>{f.days ? `${f.days} days` : "Not set"}</dd></div><div><dt>Travelers</dt><dd>{f.travelers || "Not set"}</dd></div><div><dt>Budget</dt><dd>{f.budget ? inr(Number(f.budget)) : "Not set"}</dd></div></dl><p className="mt-4 text-xs text-slate-500">Your preferences stay editable. All trip costs are estimates.</p></Card></aside></div></div>
  );
}
