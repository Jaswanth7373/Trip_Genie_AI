import Link from "next/link";
export function Footer() {
  return (
    <footer className="tg-footer mt-24 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2"><p className="text-lg font-bold text-slate-900">TripGenie AI</p><p className="mt-2 max-w-sm text-sm text-slate-600">Your intelligent personal travel concierge. Plan thoughtfully, travel confidently. A working prototype built for an internship assignment.</p></div>
        <div><p className="text-sm font-semibold text-slate-900">Product</p><ul className="mt-3 space-y-2 text-sm text-slate-600"><li><Link href="/planner">Plan a trip</Link></li><li><Link href="/destinations">Destinations</Link></li><li><Link href="/trips">Saved trips</Link></li></ul></div>
        <div><p className="text-sm font-semibold text-slate-900">About</p><ul className="mt-3 space-y-2 text-sm text-slate-600"><li><Link href="/business-insights">Business insights</Link></li><li><Link href="/#features">Features</Link></li></ul></div>
      </div>
      <p className="border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-500">All prices are planning estimates, not live fares or room rates. No bookings are made or confirmed. Weather by Open-Meteo; maps © OpenStreetMap contributors; destination photography via Wikimedia Commons.</p>
    </footer>
  );
}
