# TripGenie AI – Intelligent Travel Concierge (prototype)

Describe a trip in plain language ("Plan a 5-day family trip to Kerala for 4 under ₹50,000") and get a day-wise itinerary, stay and transport options, an estimated budget, weather, a map, and a chat assistant that edits the plan.

## Quick start
```bash
npm install
cp .env.example .env.local      # optional: add GEMINI_API_KEY
npm run dev                     # http://localhost:3000
npm test && npm run lint && npm run typecheck && npm run build
```
No API key is needed. Without one the app runs in **demo mode**: a rule-based planner over the curated dataset (`data/`).

## Architecture
- `data/` curated destinations (12), attractions with approximate lat/lng, transport/stay rate tables, cited insights.
- `lib/validation/schemas.ts` Zod schemas for requests, trips, AI output, chat commands.
- `lib/ai/` `gemini.ts` (server-only REST client, 20 s timeout, 1 retry with error feedback, Zod validation), `prompts.ts`, `requestParser.ts` (NL → form; Gemini or rules), `travelPlanner.ts`, `assistant.ts` (chat → structured edits).
- `lib/planner/generator.ts` deterministic itinerary builder (interests, companion, pace, accessibility, geographic coherence).
- `lib/budget/engine.ts` **all budget math**; `optimizer.ts` Budget Guardian optimiser.
- `lib/recommendations/scoring.ts` configurable-weight destination scoring (heuristic).
- `lib/weather/` Open-Meteo client (forecast window check) and weather-aware swaps.
- `app/api/*` parse, plan, chat, optimize, weather, export (PDF via @react-pdf/renderer), with in-memory rate limiting.
- Persistence: browser `localStorage` (demo mode).

**Design rule:** Gemini may only *choose and describe* attractions by ID from the curated list. Costs, coordinates and totals are always computed in code; unknown IDs are discarded.

## Demo script
1. Home → click the Kerala example → "Fill the form" → Generate. Open the dashboard.
2. Watch **Budget Guardian**. If over, click **Optimize my budget**; read the steps taken.
3. Click an activity's **Show on map**; open **Why this?**.
4. Open the assistant: "Reduce my budget to ₹40,000", "Replace the beach with wildlife", "More activities near Munnar".
5. Switch stay tier / transport mode and watch the totals change. Export the PDF.
6. Try `3-day trip Bengaluru to Coorg, 2 friends, ₹15,000`, then an impossible one: Goa, 6 days, 4 people, ₹8,000, luxury + flight → optimise → warnings and alternatives.
7. Set a departure date within ~16 days to see the Open-Meteo forecast and rain swaps.

## Known limitations
See the final report and the Business Insights page. Highlights: estimates not live prices, 12 destinations, no booking/availability, no auth/database, Gemini path not exercised without a key, destination photos load from loremflickr (gradient fallback), PDF uses "Rs" because the built-in font lacks ₹.
