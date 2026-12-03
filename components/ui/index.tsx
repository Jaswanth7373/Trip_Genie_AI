"use client";
import { Compass } from "lucide-react";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const V = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm",
  secondary: "bg-ocean-600 text-white hover:bg-ocean-700 shadow-sm",
  outline: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
  ghost: "text-slate-700 hover:bg-slate-100",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
} as const;
export function Button({ variant = "primary", size = "md", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof V; size?: "sm" | "md" | "lg" }) {
  return <button {...p} className={cn("tg-button inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50", size === "sm" ? "px-3 py-1.5 text-sm" : size === "lg" ? "px-6 py-3.5 text-base" : "px-4 py-2.5 text-sm", V[variant], className)} />;
}
export const Card = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div {...p} className={cn("tg-card rounded-2xl border border-slate-200/80 bg-white shadow-card", className)} />;
const T = { neutral: "bg-slate-100 text-slate-700", brand: "bg-brand-50 text-brand-700", blue: "bg-ocean-50 text-ocean-700", amber: "bg-amber-50 text-amber-800", red: "bg-red-50 text-red-700", green: "bg-emerald-50 text-emerald-700" } as const;
export const Badge = ({ tone = "neutral", className, ...p }: HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof T }) => <span {...p} className={cn("tg-badge inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", T[tone], className)} />;

export function Img({ src, alt, className, label, eager }: { src: string; alt: string; className?: string; label?: string; eager?: boolean }) {
  const [bad, setBad] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setBad(false);
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
    else setLoaded(false);
  }, [src]);

  if (!src || bad) return <div role="img" aria-label={alt} className={cn("grid h-full w-full place-items-center bg-gradient-to-br from-brand-100 via-ocean-100 to-brand-50 px-4 text-center text-sm font-semibold text-brand-700", className)}>{label ?? alt}</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onLoad={() => setLoaded(true)} onError={() => setBad(true)} className={cn("tg-image object-cover", loaded ? "opacity-100" : "opacity-90", className)} />;
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} style={delay ? { transitionDelay: `${delay}ms` } : undefined} className={cn("tg-reveal", visible && "tg-in", className)}>
      {children}
    </div>
  );
}

export const Spinner = ({ className }: { className?: string }) => <span aria-hidden className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)} />;
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cn("tg-skel rounded-xl", className)} />;
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <Card className="tg-empty flex flex-col items-center gap-3 px-6 py-14 text-center"><span aria-hidden className="tg-empty-icon"><Compass size={32} /></span><h3 className="text-lg font-semibold text-slate-900">{title}</h3><p className="max-w-md text-sm text-slate-600">{children}</p>{action}</Card>;
}
export function Alert({ tone = "amber", children, className }: { tone?: "amber" | "red" | "blue" | "green"; children: ReactNode; className?: string }) {
  const c = { amber: "border-amber-200 bg-amber-50 text-amber-900", red: "border-red-200 bg-red-50 text-red-800", blue: "border-ocean-100 bg-ocean-50 text-ocean-700", green: "border-emerald-200 bg-emerald-50 text-emerald-800" }[tone];
  return <div role="status" className={cn("tg-alert rounded-xl border px-4 py-3 text-sm", c, className)}>{children}</div>;
}
