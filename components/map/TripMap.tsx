"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Day } from "@/lib/validation/schemas";

const COLORS = ["#0d8a80", "#2563eb", "#d97706", "#7c3aed", "#db2777", "#059669", "#dc2626", "#0891b2"];
interface Props { days: Day[]; center: [number, number]; selectedId: string | null; onSelect: (id: string) => void }

export default function TripMap({ days, center, selectedId, onSelect }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<Map<string, L.Marker>>(new Map());
  const layer = useRef<L.LayerGroup | null>(null);
  const cb = useRef(onSelect); cb.current = onSelect;

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: true, scrollWheelZoom: false }).setView(center, 8);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current, g = layer.current; if (!m || !g) return;
    g.clearLayers(); markers.current.clear();
    const pts: L.LatLngTuple[] = [];
    days.forEach((d) => d.activities.forEach((a, i) => {
      if (a.lat == null || a.lng == null) return;
      const icon = L.divIcon({ className: "", html: `<div class="tg-pin" style="background:${COLORS[(d.day - 1) % COLORS.length]}">${d.day}.${i + 1}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] });
      const mk = L.marker([a.lat, a.lng], { icon, title: a.name }).addTo(g);
      const pop = document.createElement("div");
      pop.innerHTML = `<strong></strong><br/><span style="font-size:12px;color:#475569"></span>`;
      pop.querySelector("strong")!.textContent = a.name;
      pop.querySelector("span")!.textContent = `Day ${d.day} · ${a.slot} · ${a.costPerPerson ? "≈₹" + a.costPerPerson + " pp" : "free"}`;
      mk.bindPopup(pop); mk.on("click", () => cb.current(a.id));
      markers.current.set(a.id, mk); pts.push([a.lat, a.lng]);
    }));
    if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 11 }); else if (pts.length === 1) m.setView(pts[0], 11);
  }, [days]);

  useEffect(() => {
    markers.current.forEach((mk, id) => mk.getElement()?.querySelector(".tg-pin")?.classList.toggle("sel", id === selectedId));
    const mk = selectedId ? markers.current.get(selectedId) : null;
    if (mk && map.current) { map.current.flyTo(mk.getLatLng(), Math.max(map.current.getZoom(), 11), { duration: 0.6 }); mk.openPopup(); }
  }, [selectedId, days]);

  return <div ref={el} className="h-[340px] w-full lg:h-[380px]" role="application" aria-label="Trip map" />;
}
