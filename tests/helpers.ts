import { TripRequestSchema, type TripRequest } from "@/lib/validation/schemas";
export const req = (o: Partial<TripRequest> = {}): TripRequest => TripRequestSchema.parse({
  origin: "Bengaluru", destinationId: "kerala", days: 5, travelers: 4, companion: "family", budget: 50000,
  interests: ["beaches", "nature", "culture"], stay: "standard", transport: "train", pace: "balanced", ...o,
});
