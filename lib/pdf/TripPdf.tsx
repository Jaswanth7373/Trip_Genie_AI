import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { resolveDestination } from "@/lib/destinations/resolve";
import { computeBudget, stayOptions, transportOptions } from "@/lib/budget/engine";
import type { WeatherResult } from "@/lib/weather/openMeteo";
import type { Trip } from "@/lib/validation/schemas";

const rs = (n: number) => "Rs " + Math.round(n).toLocaleString("en-IN"); // Helvetica has no ₹ glyph
const s = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica", color: "#1e293b" },
  h1: { fontSize: 22, fontFamily: "Helvetica-Bold", color: "#0f6f68" }, h2: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 16, marginBottom: 6, color: "#0b3f3d" },
  muted: { color: "#64748b" }, row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  card: { borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 6, padding: 8, marginBottom: 6 }, bold: { fontFamily: "Helvetica-Bold" },
  foot: { position: "absolute", bottom: 18, left: 36, right: 36, fontSize: 8, color: "#94a3b8", textAlign: "center" },
});

export function TripPdf({ trip, weather }: { trip: Trip; weather?: WeatherResult | null }) {
  const dest = resolveDestination(trip.request), b = computeBudget(trip), r = trip.request;
  const stay = stayOptions(r, dest).find((x) => x.tier === trip.stayTier)!, tr = transportOptions(r, dest).find((x) => x.mode === trip.transportMode)!;
  return (
    <Document title={trip.title} author="TripGenie AI">
      <Page size="A4" style={s.page} wrap>
        <Text style={s.h1}>{trip.title}</Text>
        <Text style={s.muted}>{dest.name}, {dest.state} · {r.startDate ?? "dates not set"} · {r.days} days · {r.travelers} traveler(s), {r.companion} · from {r.origin}</Text>
        <Text style={{ marginTop: 8 }}>{trip.summary}</Text>
        <Text style={s.h2}>Budget (estimates, not live prices)</Text>
        {Object.entries(b.breakdown).map(([k, v]) => <View key={k} style={s.row}><Text>{k[0].toUpperCase() + k.slice(1)}</Text><Text>{rs(v)}</Text></View>)}
        <View style={[s.row, { borderTopWidth: 1, borderColor: "#cbd5e1", marginTop: 4 }]}><Text style={s.bold}>Total</Text><Text style={s.bold}>{rs(b.total)}</Text></View>
        <View style={s.row}><Text>Your budget</Text><Text>{rs(b.budget)} ({b.status === "over" ? `over by ${rs(b.overBy)}` : `${rs(b.remaining)} remaining`})</Text></View>
        <View style={s.row}><Text>Per person / per day (group)</Text><Text>{rs(b.perPerson)} / {rs(b.perDay)}</Text></View>
        <Text style={s.h2}>Day-wise itinerary</Text>
        {trip.days.map((d) => (
          <View key={d.day} style={s.card} wrap={false}>
            <Text style={s.bold}>Day {d.day}{d.date ? ` (${d.date})` : ""}: {d.title}</Text>
            {d.activities.map((a) => <View key={a.id} style={{ marginTop: 4 }}><Text><Text style={s.bold}>{a.slot[0].toUpperCase() + a.slot.slice(1)}: </Text>{a.name} ({a.location}) · {a.duration} · {a.costPerPerson ? `${rs(a.costPerPerson)} pp` : "free"}</Text><Text style={s.muted}>{a.description}</Text></View>)}
          </View>))}
        <Text style={s.h2}>Accommodation</Text>
        <Text>{trip.stayTier[0].toUpperCase() + trip.stayTier.slice(1)} category: about {rs(stay.nightlyPerRoom)} per room per night, {stay.rooms} room(s) x {stay.nights} night(s) = {rs(stay.total)}. {stay.amenities.join(", ")}. Category estimate only; no specific hotel or availability.</Text>
        <Text style={s.h2}>Transportation</Text>
        <Text>{tr.label}: about {rs(tr.total)} for the group (round trip plus local transport), roughly {tr.hoursOneWay} h one way. Estimate only; no schedules or availability.</Text>
        <Text style={s.h2}>Weather</Text>
        {weather?.forecast.length ? weather.forecast.map((w) => <Text key={w.date}>{w.date}: {w.tMin}-{w.tMax} C, {w.label}{w.precipProb != null ? `, ${w.precipProb}% rain` : ""}</Text>) : <Text style={s.muted}>{weather?.message ?? "Forecast unavailable for these dates."}</Text>}
        <Text style={s.h2}>Travel tips</Text>
        {trip.tips.map((t) => <Text key={t}>- {t}</Text>)}
        <Text style={s.foot} fixed render={({ pageNumber, totalPages }) => `TripGenie AI · estimates only, no bookings made · page ${pageNumber}/${totalPages}`} />
      </Page>
    </Document>
  );
}
