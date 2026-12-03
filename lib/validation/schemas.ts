import { z } from "zod";

export const COMPANIONS = ["solo", "couple", "family", "friends", "corporate"] as const;
export const INTERESTS = ["adventure", "nature", "beaches", "historical", "food", "shopping", "spirituality", "culture", "wildlife", "photography"] as const;
export const STAYS = ["budget", "standard", "premium", "luxury"] as const;
export const TRANSPORT_PREFS = ["train", "bus", "flight", "car", "rental", "flexible"] as const;
export const MODES = ["train", "bus", "flight", "car", "rental"] as const;
export const PACES = ["relaxed", "balanced", "packed"] as const;
export const FOODS = ["any", "vegetarian", "non-vegetarian", "vegan"] as const;
export const SLOTS = ["morning", "afternoon", "evening"] as const;

export type Companion = (typeof COMPANIONS)[number];
export type Interest = (typeof INTERESTS)[number];
export type Stay = (typeof STAYS)[number];
export type Mode = (typeof MODES)[number];
export type Pace = (typeof PACES)[number];
export type Slot = (typeof SLOTS)[number];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const CustomDestinationSchema = z.object({
  id: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).default("Custom location"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  tagline: z.string().max(160).optional(),
  imageUrl: z.string().url().optional(),
});
export type CustomDestination = z.infer<typeof CustomDestinationSchema>;

export const TripRequestSchema = z.object({
  origin: z.string().trim().min(2, "Enter your starting city").max(60),
  originAssumed: z.boolean().default(false),
  destinationId: z.string().trim().min(2, "Choose or enter a destination").max(80),
  customDestination: CustomDestinationSchema.optional(),
  startDate: isoDate.optional(),
  days: z.number().int().min(1, "At least 1 day").max(14, "Max 14 days"),
  travelers: z.number().int().min(1, "At least 1 traveler").max(20, "Max 20 travelers"),
  companion: z.enum(COMPANIONS),
  budget: z.number().int().min(1000, "Budget must be at least ₹1,000").max(5_000_000),
  interests: z.array(z.enum(INTERESTS)).max(10).default([]),
  stay: z.enum(STAYS).default("standard"),
  transport: z.enum(TRANSPORT_PREFS).default("flexible"),
  pace: z.enum(PACES).default("balanced"),
  food: z.enum(FOODS).default("any"),
  special: z.string().max(300).optional(),
  accessibility: z.boolean().default(false),
});
export type TripRequest = z.infer<typeof TripRequestSchema>;

/** Output of natural-language extraction: everything optional. */
export const ParsedRequestSchema = z.object({
  origin: z.string().nullish(),
  destinationId: z.string().nullish(),
  customDestinationName: z.string().nullish(),
  customDestination: CustomDestinationSchema.nullish(),
  startDate: isoDate.nullish(),
  days: z.number().int().min(1).max(14).nullish(),
  travelers: z.number().int().min(1).max(20).nullish(),
  companion: z.enum(COMPANIONS).nullish(),
  budget: z.number().min(1000).max(5_000_000).nullish(),
  interests: z.array(z.enum(INTERESTS)).nullish(),
  stay: z.enum(STAYS).nullish(),
  transport: z.enum(TRANSPORT_PREFS).nullish(),
  pace: z.enum(PACES).nullish(),
  food: z.enum(FOODS).nullish(),
  special: z.string().nullish(),
});
export type ParsedRequest = z.infer<typeof ParsedRequestSchema>;

export const ActivitySchema = z.object({
  id: z.string(),
  slot: z.enum(SLOTS),
  attractionId: z.string().optional(),
  name: z.string().min(1),
  description: z.string(),
  location: z.string(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  costPerPerson: z.number().min(0),
  duration: z.string(),
  category: z.string(),
  indoor: z.boolean(),
  note: z.string().optional(),
  swappedFrom: z.string().optional(),
});
export type Activity = z.infer<typeof ActivitySchema>;

export const DaySchema = z.object({
  day: z.number().int().min(1),
  date: isoDate.optional(),
  title: z.string(),
  activities: z.array(ActivitySchema),
});
export type Day = z.infer<typeof DaySchema>;

export const ChatMessageSchema = z.object({ role: z.enum(["user", "assistant"]), content: z.string(), at: z.number().optional() });
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const TripSchema = z.object({
  id: z.string(),
  createdAt: z.number(),
  title: z.string(),
  summary: z.string(),
  request: TripRequestSchema,
  days: z.array(DaySchema).min(1),
  stayTier: z.enum(STAYS),
  transportMode: z.enum(MODES),
  tips: z.array(z.string()),
  reasons: z.array(z.object({ item: z.string(), why: z.string() })),
  notes: z.array(z.string()),
  source: z.enum(["groq", "gemini", "demo"]),
  frugal: z.boolean().default(false),
  chat: z.array(ChatMessageSchema).default([]),
});
export type Trip = z.infer<typeof TripSchema>;

/** What we ask Gemini to return. Costs and coordinates are NOT accepted from the model. */
export const AiPlanSchema = z.object({
  title: z.string().min(3).max(120),
  summary: z.string().min(10).max(800),
  days: z.array(z.object({
    day: z.number().int(),
    title: z.string().max(120),
    slots: z.array(z.object({
      slot: z.enum(SLOTS),
      attractionId: z.string(),
      note: z.string().max(300).optional(),
    })).max(3),
  })).min(1),
  tips: z.array(z.string().max(240)).max(8),
  reasons: z.array(z.object({ item: z.string().max(120), why: z.string().max(300) })).max(10),
});
export type AiPlan = z.infer<typeof AiPlanSchema>;

export const AiCustomPlanSchema = z.object({
  title: z.string().min(3).max(120),
  summary: z.string().min(10).max(800),
  days: z.array(z.object({
    day: z.number().int(),
    title: z.string().max(120),
    slots: z.array(z.object({
      slot: z.enum(SLOTS),
      name: z.string().min(2).max(120),
      description: z.string().min(5).max(320),
      area: z.string().min(2).max(80),
      category: z.string().min(2).max(40),
      indoor: z.boolean().optional(),
      hours: z.number().min(0.5).max(8).optional(),
      costPerPerson: z.number().min(0).max(20000).optional(),
      note: z.string().max(300).optional(),
    })).max(3),
  })).min(1),
  tips: z.array(z.string().max(240)).max(8),
  reasons: z.array(z.object({ item: z.string().max(120), why: z.string().max(300) })).max(10),
});
export type AiCustomPlan = z.infer<typeof AiCustomPlanSchema>;

export const ChatCommandSchema = z.object({
  action: z.enum(["set_budget", "replace_activity", "best_weather", "nearby", "set_stay", "set_transport", "set_pace", "explain", "unknown"]),
  budget: z.number().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  near: z.string().optional(),
  stay: z.enum(STAYS).optional(),
  transport: z.enum(TRANSPORT_PREFS).optional(),
  pace: z.enum(PACES).optional(),
});
export type ChatCommand = z.infer<typeof ChatCommandSchema>;
