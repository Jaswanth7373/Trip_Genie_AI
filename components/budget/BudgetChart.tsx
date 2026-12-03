"use client";
import { useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui";
import type { BudgetResult } from "@/lib/budget/engine";
import { inr } from "@/lib/utils";

const LABEL: Record<string, string> = { transportation: "Transportation", accommodation: "Accommodation", food: "Food", activities: "Activities", miscellaneous: "Miscellaneous" };
const COLORS = ["#174c43", "#639b89", "#dc9a56", "#9a756b", "#a8b6b0"];

export function BudgetChart({ b, travelers }: { b: BudgetResult; travelers: number }) {
  const data = Object.entries(b.breakdown).map(([k, v]) => ({ name: LABEL[k], value: v }));
  const [payers, setPayers] = useState(travelers);
  const n = Math.max(1, Math.min(payers || 1, 50));
  return (
    <Card className="p-5">
      <h3 className="text-lg font-semibold text-slate-900">Budget breakdown <span className="text-sm font-normal text-slate-500">(estimates)</span></h3>
      <div className="mt-3 grid items-center gap-4 sm:grid-cols-2">
        <div className="h-52" aria-label="Budget breakdown pie chart" role="img">
          <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" innerRadius={52} outerRadius={84} paddingAngle={2}>{data.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}</Pie><Tooltip formatter={(v: number) => inr(v)} /></PieChart></ResponsiveContainer>
        </div>
        <ul className="space-y-2 text-sm">{data.map((d, i) => <li key={d.name} className="flex items-center justify-between"><span className="flex items-center gap-2 text-slate-700"><span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i] }} />{d.name}</span><span className="font-medium text-slate-900">{inr(d.value)}</span></li>)}
          <li className="flex items-center justify-between border-t border-slate-200 pt-2 font-semibold"><span>Total</span><span>{inr(b.total)}</span></li></ul>
      </div>
      <div className="mt-2 h-28" aria-hidden><ResponsiveContainer width="100%" height="100%"><BarChart data={[{ name: "Plan", total: b.total, budget: b.budget }]} layout="vertical" margin={{ left: 0, right: 8 }}><XAxis type="number" hide domain={[0, Math.max(b.total, b.budget) * 1.1]} /><YAxis type="category" dataKey="name" hide /><Tooltip formatter={(v: number) => inr(v)} /><Bar dataKey="total" name="Estimated total" fill={b.status === "over" ? "#dc2626" : "#0d8a80"} radius={6} /><Bar dataKey="budget" name="Your budget" fill="#cbd5e1" radius={6} /></BarChart></ResponsiveContainer></div>
      <dl className="mt-3 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-center text-sm"><div><dt className="text-xs text-slate-500">Per person</dt><dd className="font-semibold">{inr(b.perPerson)}</dd></div><div><dt className="text-xs text-slate-500">Per day (group)</dt><dd className="font-semibold">{inr(b.perDay)}</dd></div><div><dt className="text-xs text-slate-500">Person / day</dt><dd className="font-semibold">{inr(b.perPersonPerDay)}</dd></div></dl>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700"><label htmlFor="split">Split equally between</label><input id="split" type="number" min={1} max={50} value={payers} onChange={(e) => setPayers(Number(e.target.value))} className="w-16 rounded-lg border border-slate-300 px-2 py-1" /><span>payers →</span><b>{inr(b.total / n)} each</b></div>
    </Card>
  );
}
