"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

const LINKS = [["/", "Home"], ["/destinations", "Explore Destinations"], ["/#how", "How It Works"], ["/#features", "Features"], ["/business-insights", "Business Insights"], ["/trips", "Saved Trips"]] as const;

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn("tg-nav sticky top-0 z-40", scrolled && "tg-nav-scrolled")}>
      <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <Link href="/" className="tg-wordmark flex items-center gap-2.5 text-lg font-bold text-slate-900">
          <span className="tg-wordmark-badge grid h-9 w-9 place-items-center overflow-hidden rounded-xl shadow-sm">
            <svg viewBox="0 0 64 64" className="h-9 w-9" aria-hidden="true">
              <defs>
                <linearGradient id="tg-nav-bg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1f6d5c" />
                  <stop offset="100%" stopColor="#113b32" />
                </linearGradient>
                <linearGradient id="tg-nav-gold" x1="20" y1="16" x2="46" y2="48" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fff8e1" />
                  <stop offset="100%" stopColor="#efc56c" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="16" fill="url(#tg-nav-bg)" />
              <circle cx="32" cy="33" r="19" stroke="#b8d6c8" strokeOpacity="0.32" strokeWidth="1.5" fill="none" />
              <path d="M41.5 22.5L35.2 35.8L22.5 41.5L28.8 28.2L41.5 22.5Z" fill="url(#tg-nav-gold)" />
              <path d="M41.5 22.5L35.2 35.8L32 32.5L41.5 22.5Z" fill="#fffef6" />
              <circle cx="32" cy="32.5" r="2.6" fill="#144439" />
              <path d="M48 13L49.4 16.6L53 18L49.4 19.4L48 23L46.6 19.4L43 18L46.6 16.6L48 13Z" fill="#f4cf7a" />
            </svg>
          </span>
          <span>TripGenie<span className="tg-brand-ai"> AI</span></span>
        </Link>
        <ul className="hidden items-center gap-0.5 xl:flex">{LINKS.map(([h, l]) => <li key={h}><Link href={h} aria-current={pathname === h ? "page" : undefined} className="tg-nav-link rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600">{l}</Link></li>)}</ul>
        <div className="flex items-center gap-2">
          <Link href="/planner" className="hidden sm:block"><Button>Start Planning</Button></Link>
          <button className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </nav>
      {open && <div className="tg-mobile-nav border-t border-slate-200 bg-white px-4 pb-4 xl:hidden">{[...LINKS, ["/planner", "Start Planning"] as const].map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100">{l}</Link>)}</div>}
    </header>
  );
}
