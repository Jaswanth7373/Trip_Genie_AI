import { TripDashboard } from "@/components/dashboard/TripDashboard";
export const metadata = { title: "Your trip – TripGenie AI" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TripDashboard id={id} />;
}
