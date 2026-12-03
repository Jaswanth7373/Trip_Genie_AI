import { DestinationExplorer } from "@/components/dashboard/DestinationExplorer";
export const metadata = { title: "Explore destinations – TripGenie AI" };
export default function Page() {
  return <div className="tg-page mx-auto max-w-7xl px-4 py-10 sm:px-6"><p className="tg-eyebrow">THE DESTINATION COLLECTION</p><h1 className="tg-page-title text-3xl font-bold text-slate-900">Explore destinations</h1><p className="mb-6 mt-2 text-slate-600">12 curated Indian destinations with attractions, seasons and indicative budgets.</p><DestinationExplorer /></div>;
}
