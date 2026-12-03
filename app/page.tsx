import Link from "next/link";
import { ArrowRight, BarChart3, CloudSun, Compass, Map, MessageCircle, PiggyBank, Sparkles, UserRound } from "lucide-react";
import { DESTINATIONS } from "@/data/destinations";
import { destImage, destMedia } from "@/lib/images";
import { inr } from "@/lib/utils";
import { Badge, Card, Img, Reveal } from "@/components/ui";
import { HeroSearch } from "@/components/planner/HeroSearch";
import { HeroShowcase } from "@/components/planner/HeroShowcase";

const STEPS = [
  ["Tell us your preferences", "Type a sentence or fill the form: destination, dates, group, budget, interests and pace."],
  ["AI understands your request", "We extract the details and ask only for what's missing."],
  ["Get a personalised itinerary", "Day-wise plan from curated places, with stay, transport and an estimated budget calculated in code."],
  ["Explore and customise", "Chat to swap activities, cut the budget or react to the weather. The plan updates, not just the text."],
];
const FEATURES = [
  [Sparkles, "AI itinerary generation", "Groq AI selects and describes curated places; every answer is validated before you see it."],
  [PiggyBank, "Budget Guardian", "Live over/under status, one-click optimisation and a per-person split."],
  [CloudSun, "Weather-aware planning", "Real forecasts from Open-Meteo suggest indoor swaps when rain is likely."],
  [Map, "Interactive maps", "Click any activity to find it on the map. Coordinates come from our curated dataset only."],
  [UserRound, "Companion & pace aware", "Families, couples, friends and solo travellers get different picks and daily rhythm."],
  [MessageCircle, "Travel assistant", "A chat that edits your structured itinerary, budget and transport."],
] as const;
const BIZ = [["Travel agencies", "Faster quotes and itineraries with less manual research."], ["Hotels", "Reach travellers who already know their budget and style."], ["Tour operators", "Draft custom packages in minutes, not hours."], ["OTAs", "Personalised recommendations to support conversion."], ["Tourism boards", "Surface lesser-known places to the right visitors."]];

export default function Home() {
  const popular = DESTINATIONS.slice(0, 6);
  return (
    <>
      <section className="tg-hero mx-auto max-w-7xl px-4 sm:px-6">
        <div className="tg-hero-copy">
          <p className="tg-eyebrow"><span className="tg-dot" /> YOUR PERSONAL TRAVEL CONCIERGE</p>
          <h1>Less planning.<br /> <em>More exploring.</em></h1>
          <p className="tg-hero-intro">Discover India your way. Describe your dream trip and let AI build a personalised, budget-aware itinerary around you.</p>
          <HeroSearch />
          <div className="tg-hero-proof"><span><Compass size={17} /> 12 curated destinations</span><span><PiggyBank size={17} /> Budget-aware plans</span><span><CloudSun size={17} /> Weather insights</span></div>
        </div>
        <HeroShowcase />
      </section>

      <Reveal>
        <section id="how" className="tg-home-section mx-auto max-w-7xl scroll-mt-20 px-4 pt-20 sm:px-6">
          <p className="tg-eyebrow">01 / THE PROCESS</p><h2 className="text-3xl font-bold text-slate-900">A great trip starts here.</h2>
          <ol className="tg-stagger mt-8 grid gap-4 md:grid-cols-4">{STEPS.map(([t, d], i) => (
            <li key={t}><Card className="h-full p-6"><span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 font-bold text-brand-700">{i + 1}</span><h3 className="mt-4 font-semibold text-slate-900">{t}</h3><p className="mt-2 text-sm text-slate-600">{d}</p></Card></li>))}</ol>
        </section>
      </Reveal>

      <Reveal>
        <section className="tg-home-section mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="tg-eyebrow">02 / FIND YOUR NEXT ESCAPE</p><h2 className="text-3xl font-bold text-slate-900">India, in all its wonder.</h2><p className="mt-2 text-slate-600">Indicative on-ground budgets per person per day (curated estimates, excluding travel to the destination).</p></div><Link href="/destinations" className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900">See all 12 <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link></div>
          <div className="tg-stagger mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{popular.map((d) => {
            const media = destMedia(d);
            return (
              <Link key={d.id} href={`/planner?dest=${d.id}`} className="group tg-destination-link">
                <Card className="tg-destination-card overflow-hidden transition-shadow group-hover:shadow-lift">
                  <div className="tg-destination-media h-56 w-full">
                    <Img src={destImage(d)} alt={media?.alt ?? d.name} className="tg-destination-image" />
                    <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">{d.state}</span>
                    {media && <span className="absolute bottom-3 left-3.5 z-10 text-[11px] font-medium text-white/90">{media.caption}</span>}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2"><h3 className="text-lg font-semibold text-slate-900">{d.name}</h3><Badge tone="brand">{d.bestSeason}</Badge></div>
                    <p className="mt-1 text-sm text-slate-600">{d.tagline}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">≈ {inr(d.budgetPerPersonPerDay.min)}–{inr(d.budgetPerPersonPerDay.max)} <span className="font-normal text-slate-500">/ day</span></p>
                      <span className="tg-card-arrow inline-flex items-center gap-1 text-xs font-semibold text-brand-700">Plan <ArrowRight size={13} /></span>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}</div>
        </section>
      </Reveal>

      <Reveal>
        <section id="features" className="tg-home-section mx-auto max-w-7xl scroll-mt-20 px-4 pt-20 sm:px-6">
          <p className="tg-eyebrow">03 / TRAVEL SMARTER</p><h2 className="text-3xl font-bold text-slate-900">Built to plan, not just to chat.</h2>
          <div className="tg-stagger mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map(([I, t, d]) => (
            <Card key={t} className="p-6"><span className="tg-feature-icon grid h-10 w-10 place-items-center rounded-xl bg-ocean-50 text-ocean-700"><I size={20} /></span><h3 className="mt-4 font-semibold text-slate-900">{t}</h3><p className="mt-2 text-sm text-slate-600">{d}</p></Card>))}</div>
        </section>
      </Reveal>

      <Reveal>
        <section className="tg-home-section mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <Card className="tg-home-summary grid gap-8 bg-slate-50 p-8 md:grid-cols-2 md:p-12">
            <div><h2 className="text-3xl font-bold text-slate-900">Why TripGenie AI?</h2>
              <ul className="mt-5 space-y-3 text-slate-700"><li><b>One place, not twenty tabs.</b> Itinerary, budget, weather and map together.</li><li><b>Honest numbers.</b> Totals are computed in code from labelled estimates, never taken from the model.</li><li><b>No false promises.</b> We never claim live availability or confirm bookings.</li><li><b>Works offline from AI.</b> Demo mode runs on curated data with no API key.</li></ul></div>
            <div><h3 className="flex items-center gap-2 text-xl font-semibold text-slate-900"><BarChart3 size={20} className="text-brand-600" /> Business benefits</h3>
              <ul className="mt-4 divide-y divide-slate-200">{BIZ.map(([t, d]) => <li key={t} className="py-3 text-sm"><span className="font-semibold text-slate-900">{t}: </span><span className="text-slate-600">{d}</span></li>)}</ul>
              <Link href="/business-insights" className="group mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">Read the cited market research <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link></div>
          </Card>
        </section>
      </Reveal>
    </>
  );
}
