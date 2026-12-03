"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, Send, X } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/lib/validation/schemas";

export function ChatPanel({ open, onClose, messages, onSend, busy, suggestions }: { open: boolean; onClose: () => void; messages: ChatMessage[]; onSend: (m: string) => void; busy: boolean; suggestions: string[] }) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy, open]);
  if (!open) return null;
  const send = (m: string) => { if (m.trim() && !busy) { onSend(m.trim()); setText(""); } };
  return (
    <section aria-label="Travel assistant" className="tg-chat fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-2xl border border-slate-200 bg-white shadow-lift sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[560px] sm:w-[400px] sm:rounded-2xl">
      <header className="tg-chat-header flex items-center justify-between border-b border-slate-100 px-4 py-3"><p className="flex items-center gap-2 font-semibold text-slate-900"><Bot size={18} className="text-brand-600" />Travel assistant</p><button onClick={onClose} aria-label="Close chat" className="rounded-lg p-1.5 hover:bg-slate-100"><X size={18} /></button></header>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3" aria-live="polite">
        {messages.length === 0 && <p className="text-sm text-slate-600">Ask me to change your trip. I edit the itinerary, budget and transport directly. Try:</p>}
        {messages.map((m, i) => <div key={i} className={cn("tg-message max-w-[88%] rounded-2xl px-3.5 py-2 text-sm", m.role === "user" ? "ml-auto bg-brand-600 text-white" : "bg-slate-100 text-slate-800")}>{m.content}</div>)}
        {busy && <div className="tg-message flex w-fit items-center gap-2 rounded-2xl bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"><span className="flex items-center gap-1" aria-hidden><span className="tg-typing-dot" /><span className="tg-typing-dot" /><span className="tg-typing-dot" /></span>Updating…</div>}
        <div ref={end} />
      </div>
      <div className="flex flex-wrap gap-1.5 px-4 pb-2">{suggestions.map((s) => <button key={s} disabled={busy} onClick={() => send(s)} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50">{s}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-slate-100 p-3">
        <input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="e.g. Replace the beach with wildlife" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none" /><Button type="submit" disabled={busy || !text.trim()} aria-label="Send"><Send size={16} /></Button></form>
    </section>
  );
}
