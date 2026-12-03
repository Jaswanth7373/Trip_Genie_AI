"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Globe2, MapPin, Plus, Sparkles, X } from "lucide-react";
import { DESTINATIONS } from "@/data/destinations";
import { makeCustomDestination } from "@/lib/destinations/resolve";
import type { PlaceMatch } from "@/lib/destinations/lookup";
import { cn } from "@/lib/utils";
import type { CustomDestination } from "@/lib/validation/schemas";

interface DestinationPickerProps {
  destinationId: string;
  customDestination?: CustomDestination;
  onSelect: (destinationId: string, custom?: CustomDestination) => void;
  inputClassName?: string;
}

export function DestinationPicker({ destinationId, customDestination, onSelect, inputClassName }: DestinationPickerProps) {
  const curated = useMemo(() => DESTINATIONS.find((d) => d.id === destinationId), [destinationId]);
  const selectedLabel = curated
    ? `${curated.name}, ${curated.state}`
    : customDestination
      ? `${customDestination.name}${customDestination.state && customDestination.state !== "Custom location" ? `, ${customDestination.state}` : ""}`
      : destinationId
        ? destinationId.replace(/^custom-/, "").replace(/-/g, " ")
        : "";

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(selectedLabel);
  const [remote, setRemote] = useState<PlaceMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(selectedLabel);
  }, [selectedLabel]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Debounced live place search when user types something not matching the already-selected label
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2 || q === selectedLabel) {
      setRemote([]);
      return;
    }
    let active = true;
    setSearching(true);
    const t = setTimeout(() => {
      fetch(`/api/destinations/lookup?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((j: { results?: PlaceMatch[] }) => {
          if (active) setRemote(j.results ?? []);
        })
        .catch(() => active && setRemote([]))
        .finally(() => active && setSearching(false));
    }, 160);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [query, open, selectedLabel]);

  const filteredCurated = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q === selectedLabel.toLowerCase()) return DESTINATIONS;
    return DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.state.toLowerCase().includes(q) ||
        d.aliases.some((a) => a.includes(q)),
    );
  }, [query, selectedLabel]);

  const trimmed = query.trim();
  const exactCurated = DESTINATIONS.find(
    (d) => d.name.toLowerCase() === trimmed.toLowerCase() || `${d.name}, ${d.state}`.toLowerCase() === trimmed.toLowerCase(),
  );

  function pickCurated(id: string) {
    const d = DESTINATIONS.find((x) => x.id === id);
    onSelect(id, undefined);
    setQuery(d ? `${d.name}, ${d.state}` : "");
    setOpen(false);
  }

  async function pickRemote(p: PlaceMatch) {
    const custom = makeCustomDestination(p.name, { state: p.state, lat: p.lat, lng: p.lng });
    onSelect(custom.id, custom);
    setQuery(`${custom.name}, ${custom.state}`);
    setOpen(false);
    try {
      const r = await fetch(`/api/destinations/lookup?q=${encodeURIComponent(p.name)}&image=only`);
      if (r.ok) {
        const j = (await r.json()) as { imageUrl?: string | null };
        if (j.imageUrl) onSelect(custom.id, { ...custom, imageUrl: j.imageUrl });
      }
    } catch { /* optional photo enrichment */ }
  }

  async function addFreeform(name: string) {
    const clean = name.trim();
    if (clean.length < 2) return;
    if (exactCurated) {
      pickCurated(exactCurated.id);
      return;
    }
    const base = makeCustomDestination(clean);
    onSelect(base.id, base);
    setQuery(clean);
    setOpen(false);
    try {
      const r = await fetch(`/api/destinations/lookup?q=${encodeURIComponent(clean)}&image=1`);
      if (r.ok) {
        const j = (await r.json()) as { results?: PlaceMatch[] };
        const top = j.results?.[0];
        if (top) {
          const enriched = makeCustomDestination(top.name, {
            state: top.state,
            lat: top.lat,
            lng: top.lng,
            imageUrl: top.imageUrl,
          });
          onSelect(enriched.id, { ...enriched, id: base.id });
        }
      }
    } catch { /* offline fallback stays intact */ }
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative flex items-center">
        <MapPin size={16} className="pointer-events-none absolute left-3.5 text-brand-600" />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls="tg-dest-listbox"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
            if (!e.target.value.trim()) onSelect("", undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && open && trimmed.length >= 2) {
              e.preventDefault();
              if (filteredCurated.length === 1 && !remote.length) pickCurated(filteredCurated[0].id);
              else if (remote.length > 0 && !exactCurated) void pickRemote(remote[0]);
              else void addFreeform(trimmed);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Search or type any destination (e.g. Kerala, Udaipur, Leh…)"
          className={cn(inputClassName, "pl-10 pr-16")}
        />
        <div className="absolute right-2 flex items-center gap-0.5">
          {(query || destinationId) && (
            <button
              type="button"
              aria-label="Clear destination"
              onClick={() => {
                setQuery("");
                onSelect("", undefined);
                setOpen(true);
              }}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          )}
          <button
            type="button"
            aria-label="Toggle destination list"
            onClick={() => setOpen((o) => !o)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <ChevronDown size={16} className={cn("transition-transform", open && "rotate-180")} />
          </button>
        </div>
      </div>

      {destinationId && !curated && (
        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-ocean-50 px-2.5 py-0.5 text-[11px] font-medium text-ocean-700">
          <Globe2 size={11} /> Custom location added
        </span>
      )}

      {open && (
        <div
          id="tg-dest-listbox"
          role="listbox"
          className="tg-rise absolute z-30 mt-1.5 max-h-72 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-[#fffefa] p-1.5 shadow-lift"
        >
          {trimmed.length >= 2 && !exactCurated && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => void addFreeform(trimmed)}
              className="flex w-full items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-left text-sm font-medium text-brand-900 transition-colors hover:bg-brand-100"
            >
              <span className="flex items-center gap-2">
                <Plus size={15} className="shrink-0 text-brand-700" />
                Add &ldquo;{trimmed}&rdquo; as destination
              </span>
              <span className="text-[11px] font-semibold text-brand-700">Custom</span>
            </button>
          )}

          {searching && (
            <p className="px-3 py-2 text-xs text-slate-500">Searching places…</p>
          )}

          {remote.length > 0 && (
            <div className="mt-1">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Matching places</p>
              {remote.map((p, i) => (
                <button
                  type="button"
                  key={`${p.name}-${p.lat}-${i}`}
                  role="option"
                  aria-selected={false}
                  onClick={() => void pickRemote(p)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-800 transition-colors hover:bg-slate-100"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{p.name}</span>
                    {p.state && <span className="text-slate-500">, {p.state}</span>}
                  </span>
                  <span className="shrink-0 rounded-full bg-ocean-50 px-2 py-0.5 text-[10px] font-semibold text-ocean-700">Custom</span>
                </button>
              ))}
            </div>
          )}

          <div className={cn((remote.length > 0 || (trimmed.length >= 2 && !exactCurated)) && "mt-1 border-t border-slate-100 pt-1")}>
            {!trimmed && (
              <button
                type="button"
                role="option"
                aria-selected={!destinationId}
                onClick={() => pickCurated("")}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-600 transition-colors hover:bg-slate-100"
              >
                <Sparkles size={14} className="text-brand-600" /> Not sure yet, suggest some
              </button>
            )}
            {filteredCurated.length > 0 && (
              <>
                <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Curated destinations</p>
                {filteredCurated.map((d) => (
                  <button
                    type="button"
                    key={d.id}
                    role="option"
                    aria-selected={d.id === destinationId}
                    onClick={() => pickCurated(d.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                      d.id === destinationId ? "bg-brand-50 font-semibold text-brand-900" : "text-slate-800 hover:bg-slate-100",
                    )}
                  >
                    <span>
                      {d.name}, <span className="font-normal text-slate-500">{d.state}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-500">{d.bestSeason}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
