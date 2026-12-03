import { ExternalLink } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { ASSUMPTIONS, COMPETITORS, FINDINGS, FUTURE, LIMITATIONS, REVENUE_IDEAS, SOURCES } from "@/data/insights";

export const metadata = { title: "Business Insights – TripGenie AI" };
const n = (id: string) => SOURCES.findIndex((s) => s.id === id) + 1;
const Cites = ({ ids }: { ids: string[] }) => <sup className="ml-1 space-x-1">{ids.map((id) => <a key={id} href={`#${id}`} className="font-semibold text-ocean-700 hover:underline">[{n(id)}]</a>)}</sup>;

export default function Page() {
  const topics = [...new Set(FINDINGS.map((f) => f.topic))];
  return (
    <div className="tg-page tg-research mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="tg-eyebrow">RESEARCH / MARKET PERSPECTIVE</p><h1 className="tg-page-title text-3xl font-bold text-slate-900">Business insights</h1>
      <p className="mt-2 text-slate-600">Why an AI trip planner matters, who it serves, and what we can and cannot claim. Research was gathered on 3 Dec 2026 from the sources listed at the bottom.</p>

      <section className="mt-10"><div className="flex items-center gap-2"><h2 className="text-2xl font-bold text-slate-900">Verified findings (cited)</h2><Badge tone="green">Sourced</Badge></div>
        {topics.map((t) => <div key={t} className="mt-6"><h3 className="font-semibold text-slate-900">{t}</h3><ul className="mt-2 space-y-3">{FINDINGS.filter((f) => f.topic === t).map((f) => <li key={f.text} className="text-slate-700">{f.text}<Cites ids={f.src} /></li>)}</ul></div>)}</section>

      <section className="mt-12"><h2 className="text-2xl font-bold text-slate-900">Competitor landscape (documented capabilities only)</h2>
        <p className="mt-2 text-sm text-slate-600">Only capabilities described in the cited sources are listed. Absence from a row does not mean a platform lacks a feature; products change quickly.</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] border-collapse text-left text-sm"><thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-2 pr-4 font-medium">Platform</th><th className="py-2 font-medium">What the sources document</th></tr></thead>
          <tbody>{COMPETITORS.map((c) => <tr key={c.name} className="border-b border-slate-100 align-top"><td className="py-3 pr-4 font-semibold text-slate-900">{c.name}</td><td className="py-3 text-slate-700">{c.documented}<Cites ids={c.src} /></td></tr>)}
            <tr className="bg-brand-50 align-top"><td className="py-3 pr-4 font-semibold text-brand-700">TripGenie AI (this prototype)</td><td className="py-3 text-slate-700">Natural-language intake, curated-data itineraries, code-computed budgets with a Budget Guardian, weather-aware swaps (Open-Meteo), map, chat that edits the structured plan, PDF export. <b>Not</b> included: live inventory, live prices, booking, accounts.</td></tr></tbody></table></div>
        <h3 className="mt-6 font-semibold text-slate-900">Where we differ (our view)</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700"><li>Budget is the organising constraint, with explicit over/under status and optimisation.</li><li>Every number is labelled as an estimate and computed in code, which speaks to the trust gap in the findings above.</li><li>Large platforms have live inventory and booking that a prototype cannot match.</li></ul></section>

      <section className="mt-12"><div className="flex items-center gap-2"><h2 className="text-2xl font-bold text-slate-900">Our assumptions</h2><Badge tone="amber">Not verified</Badge></div>
        <p className="mt-2 text-sm text-slate-600">Business hypotheses to test with real customers. They are not research findings.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">{ASSUMPTIONS.map((a) => <Card key={a.who} className="p-5"><h3 className="font-semibold text-slate-900">{a.who}</h3><ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{a.items.map((i) => <li key={i}>{i}</li>)}</ul></Card>)}</div>
        <h3 className="mt-6 font-semibold text-slate-900">Possible revenue models (assumptions)</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">{REVENUE_IDEAS.map((r) => <li key={r}>{r}</li>)}</ul></section>

      <section className="mt-12 grid gap-6 sm:grid-cols-2">
        <Card className="p-5"><h2 className="text-lg font-bold text-slate-900">Limitations</h2><ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{LIMITATIONS.map((l) => <li key={l}>{l}</li>)}</ul></Card>
        <Card className="p-5"><h2 className="text-lg font-bold text-slate-900">Future scope</h2><ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{FUTURE.map((l) => <li key={l}>{l}</li>)}</ul></Card></section>

      <section className="mt-12"><h2 className="text-2xl font-bold text-slate-900">Sources</h2>
        <ol className="mt-4 space-y-3 text-sm">{SOURCES.map((s, i) => <li key={s.id} id={s.id} className="scroll-mt-24 text-slate-700"><span className="font-semibold">[{i + 1}]</span> {s.publication}, {s.date}. {s.title}. <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ocean-700 hover:underline">Link <ExternalLink size={12} /></a>{s.note && <span className="text-slate-500"> ({s.note})</span>}</li>)}</ol></section>
    </div>
  );
}
