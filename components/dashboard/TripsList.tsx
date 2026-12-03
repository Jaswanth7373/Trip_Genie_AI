"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { resolveDestination } from "@/lib/destinations/resolve";
import { Badge, Button, Card, Empty, Img, Skeleton } from "@/components/ui";
import { computeBudget } from "@/lib/budget/engine";
import { destImage, destMedia } from "@/lib/images";
import { deleteTrip, listTrips } from "@/lib/storage";
import { inr } from "@/lib/utils";
import type { Trip } from "@/lib/validation/schemas";

export function TripsList() {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  useEffect(() => setTrips(listTrips()), []);
  if (!trips) return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  if (!trips.length) return <Empty title="No saved trips yet" action={<Link href="/planner"><Button>Plan your first trip</Button></Link>}>Trips you generate are saved in this browser (demo mode uses localStorage, no account needed).</Empty>;
  return (
    <div className="tg-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{trips.map((t) => { const d = resolveDestination(t.request), b = computeBudget(t), media = destMedia(d); return (
      <Card key={t.id} className="tg-destination-card overflow-hidden">
        <div className="tg-destination-media h-48 w-full">
          <Img src={destImage(d)} alt={media?.alt ?? d.name} label={`${d.name} · ${d.state}`} className="tg-destination-image" />
          <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">{d.name}, {d.state}</span>
        </div>
        <div className="p-5"><h2 className="font-semibold text-slate-900">{t.title}</h2><p className="mt-1 text-sm text-slate-600">{t.request.days} days · {t.request.travelers} travelers · from {t.request.origin}</p>
          <div className="mt-3 flex items-center gap-2"><Badge tone={b.status === "over" ? "red" : "green"}>{b.status === "over" ? `${inr(b.overBy)} over` : "Within budget"}</Badge><span className="text-sm text-slate-700">≈ {inr(b.total)}</span></div>
          <div className="mt-4 flex gap-2"><Link href={`/trips/${t.id}`} className="flex-1"><Button className="w-full">Open <ArrowRight size={15} className="tg-card-arrow" /></Button></Link><Button variant="danger" aria-label={`Delete ${t.title}`} onClick={() => { if (confirm(`Delete "${t.title}"?`)) { deleteTrip(t.id); setTrips(listTrips()); } }}><Trash2 size={16} /></Button></div></div></Card>); })}</div>
  );
}
