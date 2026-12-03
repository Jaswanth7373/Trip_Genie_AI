import { TripsList } from "@/components/dashboard/TripsList";
export const metadata = { title: "Saved trips – TripGenie AI" };
export default function Page() {
  return <div className="tg-page mx-auto max-w-7xl px-4 py-10 sm:px-6"><p className="tg-eyebrow">YOUR TRAVEL LIBRARY</p><h1 className="tg-page-title text-3xl font-bold text-slate-900">Saved trips</h1><p className="mb-8 mt-2 text-slate-600">Stored locally in this browser.</p><TripsList /></div>;
}
