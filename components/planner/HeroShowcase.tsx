"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { DESTINATIONS } from "@/data/destinations";
import { destImage, destMedia } from "@/lib/images";
import { inr } from "@/lib/utils";

export function HeroShowcase() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % DESTINATIONS.length), 5500);
    return () => clearInterval(t);
  }, [paused]);

  const d = DESTINATIONS[idx];
  const media = destMedia(d);
  const prev = () => setIdx((i) => (i - 1 + DESTINATIONS.length) % DESTINATIONS.length);
  const next = () => setIdx((i) => (i + 1) % DESTINATIONS.length);

  return (
    <div
      className="tg-hero-visual group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="tg-hero-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={d.id}
          src={destImage(d)}
          alt={media?.alt ?? `${d.name}, ${d.state}`}
          className="tg-hero-image"
          loading="eager"
          decoding="async"
        />
      </div>

      <div className="tg-float-card">
        <span className="tg-icon-tile">
          <Sparkles size={20} />
        </span>
        <div>
          <strong>Made for you.</strong>
          <small>
            From {inr(d.budgetPerPersonPerDay.min)}/day · {d.bestSeason}
          </small>
        </div>
      </div>

      <div className="tg-hero-image-label">
        <span className="tg-eyebrow">
          {media?.caption ?? "CURATED ESCAPE"} · {d.state}
        </span>
        <strong>
          {d.name}, India
        </strong>
        <span>{d.tagline}</span>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Link
            href={`/planner?dest=${d.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-brand-900 shadow-sm backdrop-blur transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white"
          >
            Plan {d.name} <ArrowRight size={13} />
          </Link>
          {media && (
            <a
              href={media.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-white/75 underline-offset-2 transition-colors hover:text-white hover:underline"
            >
              Wikimedia Commons
            </a>
          )}
        </div>
      </div>

      <div className="tg-visual-controls">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous destination"
            className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur-md transition hover:bg-black/45"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next destination"
            className="grid h-8 w-8 place-items-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur-md transition hover:bg-black/45"
          >
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="tg-visual-index" aria-live="polite">
          {String(idx + 1).padStart(2, "0")} / {String(DESTINATIONS.length).padStart(2, "0")} <span />
        </div>
      </div>
    </div>
  );
}
