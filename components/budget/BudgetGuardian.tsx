"use client";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldCheck, Wand2 } from "lucide-react";
import { Alert, Button, Card, Spinner } from "@/components/ui";
import type { BudgetResult } from "@/lib/budget/engine";
import type { OptimizeResult } from "@/lib/budget/optimizer";
import { cn, inr } from "@/lib/utils";

const NAMES: Record<string, string> = { transportation: "transportation", accommodation: "accommodation", food: "food", activities: "activities", miscellaneous: "miscellaneous" };

export function BudgetGuardian({ b, onOptimize, onBudget, onSwitch, result, busy }: { b: BudgetResult; onOptimize: () => void; onBudget: (n: number) => void; onSwitch: (id: string) => void; result: OptimizeResult | null; busy: boolean }) {
  const [edit, setEdit] = useState(false), [val, setVal] = useState(String(b.budget));
  const pct = Math.min(b.utilizationPct, 100);
  const tone = b.status === "over" ? "red" : b.status === "near" ? "amber" : "green";
  const bar = { red: "bg-red-500", amber: "bg-amber-500", green: "bg-emerald-500" }[tone];
  return (
    <Card className={cn("tg-budget p-5", b.status === "over" && "border-red-200")}>
      <div className="flex items-start justify-between gap-3">
        <div><p className="flex items-center gap-2 text-sm font-semibold text-slate-900"><ShieldCheck size={18} className="text-brand-600" />Budget Guardian</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{inr(b.total)} <span className="text-sm font-medium text-slate-500">of {inr(b.budget)}</span></p></div>
        <span className={cn("flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold", { red: "bg-red-50 text-red-700", amber: "bg-amber-50 text-amber-800", green: "bg-emerald-50 text-emerald-700" }[tone])}>
          {b.status === "over" ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}{b.status === "over" ? `${inr(b.overBy)} over` : `${inr(b.remaining)} left`}</span>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(b.utilizationPct)} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used"><div className={cn("tg-budget-progress h-full rounded-full transition-all", bar)} style={{ width: `${pct}%` }} /></div>
      <p className="mt-1.5 text-xs text-slate-500">{b.utilizationPct}% of budget used. All figures are estimates calculated from curated data.</p>
      {b.status === "over" && <Alert tone="red" className="mt-3">Over budget. Biggest costs: {b.top.slice(0, 2).map((t) => `${NAMES[t.key]} (${inr(t.amount)})`).join(" and ")}.</Alert>}
      {b.status === "near" && <Alert tone="amber" className="mt-3">You&apos;re close to your limit. Small changes could push the trip over.</Alert>}
      <div className="mt-4 flex flex-wrap gap-2">
        {b.status === "over" && <Button onClick={onOptimize} disabled={busy}>{busy ? <Spinner /> : <Wand2 size={16} />}Optimize my budget</Button>}
        {!edit ? <Button variant="outline" onClick={() => { setVal(String(b.budget)); setEdit(true); }}>Edit budget</Button> : (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = Math.round(Number(val)); if (n >= 1000) { onBudget(n); setEdit(false); } }}>
            <input aria-label="New budget in rupees" type="number" min={1000} step={500} value={val} onChange={(e) => setVal(e.target.value)} className="w-32 rounded-xl border border-slate-300 px-3 py-2 text-sm" /><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button></form>)}
      </div>
      {result && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
          <p className="font-semibold text-slate-900">{result.fits ? "Optimized: your plan now fits." : "Couldn't fully fit this budget."}</p>
          {result.steps.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">{result.steps.map((s) => <li key={s}>{s}</li>)}</ul>}
          {result.suggestions.map((s) => <p key={s} className="mt-2 text-slate-700">{s}</p>)}
          {result.alternatives.length > 0 && <div className="mt-3"><p className="font-medium text-slate-900">Comparable alternatives within budget (minimum estimate):</p>
            <div className="mt-2 flex flex-wrap gap-2">{result.alternatives.map((a) => <Button key={a.id} size="sm" variant="outline" onClick={() => onSwitch(a.id)}>{a.name} ≈ {inr(a.minTotal)}</Button>)}</div></div>}
        </div>)}
    </Card>
  );
}
