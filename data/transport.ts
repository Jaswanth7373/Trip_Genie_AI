// Rule-based fare ESTIMATES (₹). Not live prices; no schedules or availability are modelled.
export const ORIGINS: { name: string; lat: number; lng: number; aliases: string[] }[] = [
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946, aliases: ["bengaluru", "bangalore", "blr"] },
  { name: "Mumbai", lat: 19.076, lng: 72.8777, aliases: ["mumbai", "bombay"] },
  { name: "Delhi", lat: 28.6139, lng: 77.209, aliases: ["delhi", "new delhi", "ncr", "gurgaon", "noida"] },
  { name: "Chennai", lat: 13.0827, lng: 80.2707, aliases: ["chennai", "madras"] },
  { name: "Hyderabad", lat: 17.385, lng: 78.4867, aliases: ["hyderabad"] },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639, aliases: ["kolkata", "calcutta"] },
  { name: "Pune", lat: 18.5204, lng: 73.8567, aliases: ["pune"] },
  { name: "Kochi", lat: 9.9312, lng: 76.2673, aliases: ["kochi", "cochin"] },
  { name: "Ahmedabad", lat: 23.0225, lng: 72.5714, aliases: ["ahmedabad"] },
  { name: "Jaipur", lat: 26.9124, lng: 75.7873, aliases: ["jaipur"] },
  { name: "Lucknow", lat: 26.8467, lng: 80.9462, aliases: ["lucknow"] },
  { name: "Coimbatore", lat: 11.0168, lng: 76.9558, aliases: ["coimbatore"] },
  { name: "Mangaluru", lat: 12.9141, lng: 74.856, aliases: ["mangaluru", "mangalore"] },
  { name: "Thiruvananthapuram", lat: 8.5241, lng: 76.9366, aliases: ["thiruvananthapuram", "trivandrum"] },
  { name: "Chandigarh", lat: 30.7333, lng: 76.7794, aliases: ["chandigarh"] },
  { name: "Mysuru", lat: 12.2958, lng: 76.6394, aliases: ["mysuru", "mysore"] },
  { name: "Goa", lat: 15.4909, lng: 73.8278, aliases: ["goa"] },
];
export const DEFAULT_ORIGIN = "Bengaluru";

export const RATES = {
  roadFactor: 1.3,
  busPerKm: 1.8, busMin: 150,
  trainPerKm: 1.2, trainMin: 200,
  flightPerKm: 4.5, flightMin: 2800, flightAirportTransferPP: 500,
  cabPerKm: 13, rentalPerDay: 1800, rentalFuelPerKm: 7,
  vehicleSeats: 4,
};
export const STAY_ROOM_BASE = { budget: 900, standard: 2000, premium: 4500, luxury: 9500 } as const;
export const FOOD_BASE = { budget: 350, standard: 550, premium: 900, luxury: 1500 } as const;
export const MISC_RATE = 0.08;
export const AMENITIES = {
  budget: ["Fan/AC room", "Shared or basic facilities", "Homestay or guesthouse style"],
  standard: ["AC room", "Breakfast usually included", "Wi-Fi", "3-star style"],
  premium: ["Large room", "Pool or spa on many properties", "Restaurant", "4-star style"],
  luxury: ["Suite or villa", "Spa and pool", "Concierge", "5-star style"],
} as const;
