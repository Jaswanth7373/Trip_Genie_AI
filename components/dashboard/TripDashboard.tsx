"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, Download, MessageCircle, RefreshCw, Users, Wallet } from "lucide-react";
import { resolveDestination } from "@/lib/destinations/resolve";
import { Alert, Badge, Button, Card, Empty, Skeleton, Spinner } from "@/components/ui";
import { BudgetGuardian } from "@/components/budget/BudgetGuardian";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { Itinerary } from "@/components/itinerary/Itinerary";
import { TripMapLazy } from "@/components/map/TripMapLazy";
import { StayTransport } from "@/components/dashboard/StayTransport";
import { WeatherPanel } from "@/components/dashboard/WeatherPanel";
import { computeBudget, stayOptions, transportOptions } from "@/lib/budget/engine";
import { destImage, destMedia } from "@/lib/images";
import { optimizeTrip, type OptimizeResult } from "@/lib/budget/optimizer";
import { getTrip, saveTrip } from "@/lib/storage";
import { inr } from "@/lib/utils";
import type { WeatherResult } from "@/lib/weather/openMeteo";
import { applyAllSwaps, applySwap, suggestSwaps } from "@/lib/weather/swaps";
import { TripSchema, type Mode, type Stay, type Trip } from "@/lib/validation/schemas";

const BudgetChart = dynamic(() => import("@/components/budget/BudgetChart").then((m) => m.BudgetChart), {
  ssr: false,
  loading: () => <Skeleton className="h-80" />,
});

export function TripDashboard({ id }: { id: string }) {
  const router = useRouter();
  const [trip, setTripState] = useState<Trip | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherResult | null>(null), [wLoading, setWLoading] = useState(false);
  const [opt, setOpt] = useState<OptimizeResult | null>(null);
  const [busy, setBusy] = useState<"opt" | "regen" | "pdf" | "chat" | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [toast, setToast] = useState<{ tone: "green" | "red" | "blue"; text: string } | null>(null);

  useEffect(() => { setTripState(getTrip(id) ?? null); setLoaded(true); }, [id]);
  const setTrip = useCallback((t: Trip) => { setTripState(t); saveTrip(t); }, []);
  const dest = trip ? resolveDestination(trip.request) : undefined;

  useEffect(() => {
    if (!trip || !dest) return;
    const r = trip.request; if (!r.startDate) { setWeather(null); return; }
    let live = true; setWLoading(true);
    fetch(`/api/weather?dest=${encodeURIComponent(r.destinationId)}&lat=${dest.lat}&lng=${dest.lng}&start=${r.startDate}&days=${r.days}`).then((x) => x.json()).then((j) => live && setWeather(j.error ? null : j)).catch(() => live && setWeather(null)).finally(() => live && setWLoading(false));
    return () => { live = false; };
  }, [trip?.request.destinationId, trip?.request.startDate, trip?.request.days, dest?.lat, dest?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const budget = useMemo(() => (trip ? computeBudget(trip) : null), [trip]);
  const stays = useMemo(() => (trip && dest ? stayOptions(trip.request, dest) : []), [trip, dest]);
  const transports = useMemo(() => (trip && dest ? transportOptions(trip.request, dest) : []), [trip, dest]);
  const swaps = useMemo(() => (trip && weather?.forecast.length ? suggestSwaps(trip, weather.forecast) : []), [trip, weather]);

  if (!loaded) return <div className="mx-auto max-w-7xl space-y-4 px-4 py-10"><Skeleton className="h-24" /><Skeleton className="h-96" /></div>;
  if (!trip || !budget || !dest) return <div className="mx-auto max-w-2xl px-4 py-16"><Empty title="Trip not found" action={<Link href="/planner"><Button>Plan a new trip</Button></Link>}>Trips are stored in this browser. It may have been deleted, or it was created on another device.</Empty></div>;

  const say = (tone: "green" | "red" | "blue", text: string) => { setToast({ tone, text }); setTimeout(() => setToast(null), 6000); };
  const update = (t: Trip) => { setTrip(t); setOpt(null); };
  const withReq = (patch: Partial<Trip["request"]>, extra: Partial<Trip> = {}) => update({ ...trip, request: { ...trip.request, ...patch }, ...extra });

  async function post<T>(url: string, body: unknown): Promise<T> {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error ?? "Request failed"); return j;
  }
  function optimize() {
    if (!trip) return;
    const r = optimizeTrip(trip);
    setTrip(r.trip);
    setOpt(r);
    say(r.fits ? "green" : "red", r.fits ? "Budget optimized. Your plan was updated." : "Optimized as far as possible, but the budget is still exceeded.");
  }
  async function regenerate(req = trip!.request, go = false) {
    setBusy("regen");
    try { const j = await post<{ trip: Trip; warnings: string[] }>("/api/ai/plan", { request: req }); const nt = TripSchema.parse({ ...j.trip, id: go ? j.trip.id : trip!.id, createdAt: trip!.createdAt, notes: [...j.warnings, ...j.trip.notes], chat: go ? [] : trip!.chat }); setTrip(nt); setOpt(null); if (go) router.push(`/trips/${nt.id}`); else say("green", "Itinerary regenerated."); }
    catch (e) { say("red", (e as Error).message); } finally { setBusy(null); }
  }
  async function exportPdf() {
    setBusy("pdf");
    try {
      const r = await fetch("/api/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trip, weather }) });
      if (!r.ok) throw new Error((await r.json()).error ?? "Export failed");
      const url = URL.createObjectURL(await r.blob()); const a = document.createElement("a"); a.href = url; a.download = `${trip!.title.replace(/[^a-z0-9]+/gi, "-")}.pdf`; a.click(); URL.revokeObjectURL(url);
    } catch (e) { say("red", (e as Error).message); } finally { setBusy(null); }
  }
  async function send(message: string) {
    setBusy("chat");
    const base = [...trip!.chat, { role: "user" as const, content: message, at: Date.now() }];
    setTripState({ ...trip!, chat: base });
    try {
      const j = await post<{ reply: string; trip: Trip; changed: boolean }>("/api/ai/chat", { trip: { ...trip, chat: base }, message, forecast: weather?.forecast ?? [] });
      setTrip({ ...j.trip, chat: [...base, { role: "assistant", content: j.reply, at: Date.now() }] }); if (j.changed) setOpt(null);
    } catch (e) { setTrip({ ...trip!, chat: [...base, { role: "assistant", content: `Sorry, that failed: ${(e as Error).message}` }] }); } finally { setBusy(null); }
  }

  const firstArea = (dest.id === "kerala" ? "Munnar" : dest.name);
  const dateLabel = trip.request.startDate ? `${new Date(trip.request.startDate + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })} · ${trip.request.days} days` : `${trip.request.days} days (dates not set)`;

  const media = destMedia(dest);
  const headerImg = destImage(dest);
  const headerBg = headerImg
    ? `linear-gradient(90deg, rgba(14, 42, 37, .94), rgba(14, 42, 37, .8) 58%, rgba(14, 42, 37, .38)), url(${headerImg})`
    : `linear-gradient(135deg, #123c33 0%, #195c4e 55%, #285662 100%)`;
  return (
    <div className="tg-page tg-dashboard mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="tg-trip-header" style={{ backgroundImage: headerBg }}><div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl"><div className="flex flex-wrap gap-2"><Badge tone="brand">{dest.name}</Badge>{dest.isCustom && <Badge tone="blue">Custom destination</Badge>}<Badge tone={trip.source === "demo" ? "neutral" : "blue"}>{trip.source === "groq" ? "Planned with Groq AI" : trip.source === "gemini" ? "Planned with Gemini" : "Demo planner (curated data)"}</Badge><Badge tone="amber">Prices are estimates</Badge></div>
          <h1 className="tg-trip-title mt-3 text-3xl font-bold">{trip.title}</h1><p className="tg-trip-sub mt-2">{trip.summary}</p>
          <p className="tg-trip-meta mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span className="flex items-center gap-1.5"><Calendar size={15} />{dateLabel}</span><span className="flex items-center gap-1.5"><Users size={15} />{trip.request.travelers} traveler{trip.request.travelers > 1 ? "s" : ""} · {trip.request.companion}</span><span className="flex items-center gap-1.5"><Wallet size={15} />From {trip.request.origin} · est. {inr(budget.total)}</span></p></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={exportPdf} disabled={!!busy}>{busy === "pdf" ? <Spinner /> : <Download size={16} />}Export PDF</Button><Button variant="outline" onClick={() => regenerate()} disabled={!!busy}>{busy === "regen" ? <Spinner /> : <RefreshCw size={16} />}Regenerate</Button><Link href="/planner"><Button>New trip</Button></Link></div>
      </div>
      {media && <p className="mt-4 text-right text-[11px] text-white/75">{media.caption} · <a href={media.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-white hover:underline">{media.credit}</a></p>}
      </div>
      {toast && <Alert tone={toast.tone} className="mt-4">{toast.text}</Alert>}
      {trip.notes.length > 0 && <Alert tone="blue" className="mt-4"><ul className="list-disc space-y-1 pl-5">{trip.notes.map((n, i) => <li key={`${i}-${n}`}>{n}</li>)}</ul></Alert>}

      <div className="tg-dashboard-grid mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,390px)]">
        <div className="min-w-0 space-y-10">
          <section><h2 className="mb-4 text-xl font-bold text-slate-900">Itinerary</h2><Itinerary trip={trip} selectedId={sel} onSelect={setSel} travelers={trip.request.travelers} /></section>
          <section><h2 className="mb-4 text-xl font-bold text-slate-900">Stay and transport</h2>
            <StayTransport stays={stays} transports={transports} stay={trip.stayTier} mode={trip.transportMode} onStay={(s: Stay) => withReq({ stay: s }, { stayTier: s })} onMode={(m: Mode) => withReq({ transport: m }, { transportMode: m })} /></section>
          <section><h2 className="mb-4 text-xl font-bold text-slate-900">Why these recommendations</h2>
            <Card className="divide-y divide-slate-100">{trip.reasons.map((r, i) => <div key={`${i}-${r.item}`} className="px-5 py-3 text-sm"><p className="font-semibold text-slate-900">{r.item}</p><p className="text-slate-600">{r.why}</p></div>)}</Card>
            <h3 className="mb-2 mt-6 font-semibold text-slate-900">Travel tips</h3><ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{trip.tips.map((t, i) => <li key={`${i}-${t}`}>{t}</li>)}</ul></section>
        </div>
        <aside className="min-w-0 space-y-6 lg:self-start">
          <BudgetGuardian b={budget} busy={busy === "opt"} result={opt} onOptimize={optimize} onBudget={(n) => withReq({ budget: n })} onSwitch={(d) => regenerate({ ...trip.request, destinationId: d, stay: "budget", transport: "flexible" }, true)} />
          <Card className="overflow-hidden p-3"><div className="px-2 pb-3 pt-1"><p className="tg-eyebrow">YOUR JOURNEY ON THE MAP</p><h3 className="mt-1 text-lg font-semibold text-slate-900">Explore your route</h3></div><TripMapLazy days={trip.days} center={[dest.lat, dest.lng]} selectedId={sel} onSelect={setSel} /><p className="px-2 py-1.5 text-xs text-slate-500">Coordinates are approximate, from our curated dataset. Click a pin or an activity to focus.</p></Card>
          <WeatherPanel w={weather} loading={wLoading} swaps={swaps} hasDates={!!trip.request.startDate} onApply={(s) => { update(applySwap(trip, s)); say("green", `Swapped ${s.fromName} for ${s.toName}.`); }} onApplyAll={() => { update(applyAllSwaps(trip, swaps)); say("green", "Applied all weather swaps."); }} />
          <BudgetChart b={budget} travelers={trip.request.travelers} />
        </aside>
      </div>

      {!chatOpen && <button onClick={() => setChatOpen(true)} className="tg-chat-launch fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3.5 font-semibold text-white shadow-lift hover:bg-brand-700"><MessageCircle size={18} />Ask assistant</button>}
      <ChatPanel open={chatOpen} onClose={() => setChatOpen(false)} messages={trip.chat} busy={busy === "chat"} onSend={send} suggestions={["Reduce my budget to ₹40,000", "Replace the beach with wildlife", "Which day has the best weather?", `More activities near ${firstArea}`]} />
    </div>
  );
}
