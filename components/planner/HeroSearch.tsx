"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui";

const EXAMPLES = ["Plan a 5-day family trip to Kerala for 4 under ₹50,000", "3-day trip Bengaluru to Coorg, 2 friends, ₹15,000", "4-day couple trip to Goa under ₹40k, beaches and food"];

export function HeroSearch() {
  const router = useRouter();
  const [text, setText] = useState("");
  useEffect(() => { router.prefetch("/planner"); }, [router]);
  const go = (q: string) => router.push(q.trim() ? `/planner?q=${encodeURIComponent(q.trim())}` : "/planner");
  return (
    <div className="tg-hero-search w-full max-w-3xl">
      <form onSubmit={(e) => { e.preventDefault(); go(text); }} className="tg-search-form flex flex-col gap-2 rounded-2xl bg-white p-2 sm:flex-row" role="search">
        <label htmlFor="hero-q" className="sr-only">Describe your trip</label>
        <div className="flex flex-1 items-center gap-3 px-3"><Sparkles className="shrink-0 text-brand-600" size={20} />
          <input id="hero-q" value={text} onChange={(e) => setText(e.target.value)} placeholder="Where would you love to go?" className="w-full bg-transparent py-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none" /></div>
        <Button size="lg" type="submit">Start Planning</Button>
      </form>
      <p className="mt-4 text-xs font-semibold text-slate-500">TRY AN IDEA</p><div className="tg-example-list mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => <button key={e} onClick={() => go(e)} className="tg-example rounded-full px-3 py-1.5 text-left text-xs">{e}</button>)}
      </div>
    </div>
  );
}
