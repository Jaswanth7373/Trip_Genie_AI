import { Suspense } from "react";
import { PlannerClient } from "@/components/planner/PlannerClient";
import { Skeleton } from "@/components/ui";
export const metadata = { title: "Plan your trip – TripGenie AI" };
export default function Page() {
  return <Suspense fallback={<div className="mx-auto max-w-4xl space-y-4 px-4 py-10"><Skeleton className="h-10 w-64" /><Skeleton className="h-40" /><Skeleton className="h-96" /></div>}><PlannerClient /></Suspense>;
}
