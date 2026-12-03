import type { Interest } from "@/lib/validation/schemas";

export interface Attraction {
  id: string; destId: string; area: string; name: string; lat: number; lng: number; // approximate curated coordinates
  category: string; interests: Interest[]; cost: number; // ₹ per person, estimate
  hours: number; best: "morning" | "afternoon" | "evening" | "any"; indoor: boolean;
  intensity: 1 | 2 | 3; desc: string; local?: boolean;
}

type Row = [string, string, string, number, number, string, Interest[], number, number, Attraction["best"], boolean, 1 | 2 | 3, string, boolean?];
const mk = (destId: string, rows: Row[]): Attraction[] =>
  rows.map(([key, area, name, lat, lng, category, interests, cost, hours, best, indoor, intensity, desc, local]) => ({
    id: `${destId}-${key}`, destId, area, name, lat, lng, category, interests, cost, hours, best, indoor, intensity, desc, local,
  }));

export const ATTRACTIONS: Attraction[] = [
  ...mk("kerala", [
    ["fortkochi", "Kochi", "Fort Kochi & Chinese fishing nets", 9.9658, 76.2421, "Heritage", ["historical", "culture", "photography"], 0, 3, "evening", false, 1, "Stroll colonial lanes and watch the cantilevered nets at sunset."],
    ["mattancherry", "Kochi", "Mattancherry Palace & Jew Town", 9.9578, 76.2594, "Heritage", ["historical", "culture", "shopping"], 100, 2, "morning", true, 1, "Murals, antiques and spice shops in a historic quarter."],
    ["kathakali", "Kochi", "Kathakali performance", 9.9667, 76.2406, "Culture", ["culture"], 400, 2, "evening", true, 1, "Classical Kerala dance-drama with a make-up demonstration.", true],
    ["alleppey", "Alleppey", "Alleppey backwater cruise", 9.4981, 76.3388, "Nature", ["nature", "photography"], 700, 4, "morning", false, 1, "Shared shikara/canoe through palm-lined canals."],
    ["kuttanad", "Alleppey", "Village canoe & toddy-shop lunch", 9.4700, 76.4000, "Local", ["culture", "food"], 500, 3, "afternoon", false, 1, "Paddy-field villages and a Kerala meal with a local family.", true],
    ["munnartea", "Munnar", "Munnar tea gardens", 10.0889, 77.0595, "Nature", ["nature", "photography"], 200, 3, "morning", false, 1, "Walk through rolling tea estates."],
    ["periyar", "Thekkady", "Periyar Wildlife Sanctuary", 9.4670, 77.2370, "Wildlife", ["wildlife", "nature"], 600, 4, "morning", false, 2, "Boat or forest-trail safari for elephants and birds."],
    ["spice", "Thekkady", "Spice plantation walk", 9.5990, 77.1700, "Local", ["food", "nature", "shopping"], 300, 2, "afternoon", false, 1, "Guided walk among cardamom, pepper and clove.", true],
    ["kumarakom", "Kumarakom", "Kumarakom Bird Sanctuary", 9.6177, 76.4301, "Wildlife", ["wildlife", "nature", "photography"], 150, 2.5, "morning", false, 1, "Backwater sanctuary for migratory and resident birds."],
    ["thattekkad", "Thattekkad", "Thattekkad Bird Sanctuary", 10.1319, 76.6934, "Wildlife", ["wildlife", "nature", "photography"], 200, 3, "morning", false, 2, "Forest birdwatching walk with a local guide."],
    ["kovalam", "Trivandrum", "Kovalam beach", 8.4004, 76.9787, "Beach", ["beaches"], 0, 3, "evening", false, 1, "Crescent beach with calm water and sunset views."],
    ["varkala", "Trivandrum", "Varkala cliff beach", 8.7379, 76.7163, "Beach", ["beaches", "photography", "spirituality"], 0, 3, "afternoon", false, 1, "Red cliffs above the sea with cafes along the edge."],
  ]),
  ...mk("goa", [
    ["baga", "North Goa", "Baga & Calangute beaches", 15.5553, 73.7517, "Beach", ["beaches", "adventure"], 0, 3, "evening", false, 1, "Lively beaches with water sports and shacks."],
    ["aguada", "North Goa", "Fort Aguada", 15.4927, 73.7737, "Heritage", ["historical", "photography"], 50, 2, "morning", false, 1, "17th-century Portuguese fort and lighthouse."],
    ["flea", "North Goa", "Anjuna flea market", 15.5736, 73.7413, "Shopping", ["shopping", "culture"], 0, 3, "evening", false, 1, "Wednesday market with crafts and clothes (check day).", true],
    ["bomjesus", "Old Goa", "Basilica of Bom Jesus & Se Cathedral", 15.5009, 73.9116, "Heritage", ["historical", "spirituality", "culture"], 0, 2, "morning", true, 1, "UNESCO-listed churches of Old Goa."],
    ["fontainhas", "Panaji", "Fontainhas Latin Quarter walk", 15.4989, 73.8278, "Heritage", ["culture", "photography", "food"], 0, 2, "afternoon", false, 1, "Colourful Portuguese-era lanes and bakeries.", true],
    ["palolem", "South Goa", "Palolem beach", 15.0100, 74.0232, "Beach", ["beaches", "nature"], 0, 4, "afternoon", false, 1, "Quiet, scenic bay for a slow day."],
    ["dudhsagar", "South Goa", "Dudhsagar Falls jeep trip", 15.3144, 74.3143, "Nature", ["nature", "adventure", "photography"], 700, 5, "morning", false, 3, "Jeep ride to a four-tier waterfall (seasonal)."],
  ]),
  ...mk("coorg", [
    ["abbey", "Madikeri", "Abbey Falls", 12.4540, 75.7184, "Nature", ["nature", "photography"], 50, 2, "morning", false, 1, "Waterfall through coffee and spice estates."],
    ["rajaseat", "Madikeri", "Raja's Seat sunset", 12.4208, 75.7389, "Nature", ["nature", "photography"], 20, 2, "evening", false, 1, "Garden viewpoint over the valley."],
    ["fort", "Madikeri", "Madikeri Fort & museum", 12.4195, 75.7396, "Heritage", ["historical", "culture"], 25, 1.5, "afternoon", true, 1, "Small fort with a district museum."],
    ["coffee", "Madikeri", "Coffee plantation tour", 12.4100, 75.7600, "Local", ["food", "nature"], 400, 2.5, "morning", false, 1, "Bean-to-cup walk with a tasting.", true],
    ["dubare", "Kushalnagar", "Dubare elephant camp", 12.3956, 75.9183, "Wildlife", ["wildlife", "adventure"], 500, 3, "morning", false, 2, "Riverside elephant camp and optional coracle ride."],
    ["namdroling", "Kushalnagar", "Namdroling Monastery, Bylakuppe", 12.4313, 76.2597, "Spiritual", ["spirituality", "culture", "photography"], 0, 2, "afternoon", true, 1, "One of the largest Tibetan settlements in India."],
    ["talacauvery", "Bhagamandala", "Talacauvery & Bhagamandala", 12.3836, 75.4966, "Spiritual", ["spirituality", "nature"], 0, 3, "afternoon", false, 2, "Source of the Kaveri river and a river-confluence temple."],
  ]),
  ...mk("ooty", [
    ["botanical", "Ooty", "Government Botanical Gardens", 11.4192, 76.7115, "Nature", ["nature", "photography"], 50, 2, "morning", false, 1, "Terraced gardens established in 1848."],
    ["lake", "Ooty", "Ooty Lake boating", 11.4035, 76.6820, "Nature", ["nature"], 200, 1.5, "afternoon", false, 1, "Pedal or row boats on a tree-lined lake."],
    ["doddabetta", "Ooty", "Doddabetta Peak", 11.4003, 76.7352, "Nature", ["nature", "photography"], 20, 1.5, "morning", false, 1, "Highest viewpoint in the Nilgiris."],
    ["toytrain", "Ooty", "Nilgiri Mountain Railway ride", 11.4102, 76.6950, "Heritage", ["culture", "historical", "photography"], 300, 2, "morning", false, 1, "Heritage rack railway (book via IRCTC; availability varies)."],
    ["teamuseum", "Ooty", "Tea factory & museum", 11.3865, 76.7144, "Local", ["food", "shopping"], 50, 1.5, "afternoon", true, 1, "See tea processing and buy fresh leaf.", true],
    ["rose", "Ooty", "Rose Garden", 11.4120, 76.7070, "Nature", ["nature", "photography"], 30, 1.5, "evening", false, 1, "Terraced garden with thousands of rose varieties."],
  ]),
  ...mk("manali", [
    ["hadimba", "Manali", "Hadimba Devi Temple", 32.2480, 77.1800, "Spiritual", ["spirituality", "culture", "photography"], 0, 1.5, "morning", false, 1, "Wooden temple in a cedar forest."],
    ["oldmanali", "Manali", "Old Manali & Manu Temple", 32.2560, 77.1810, "Local", ["culture", "food"], 0, 3, "afternoon", false, 1, "Cafes, lanes and an ancient temple.", true],
    ["mall", "Manali", "Mall Road evening", 32.2396, 77.1887, "Shopping", ["shopping", "food"], 0, 2, "evening", false, 1, "Woollens, handicrafts and street food."],
    ["vashisht", "Manali", "Vashisht hot springs", 32.2650, 77.1890, "Nature", ["nature", "spirituality"], 50, 2, "morning", false, 1, "Village known for natural hot-water baths."],
    ["solang", "Solang", "Solang Valley activities", 32.3167, 77.1583, "Adventure", ["adventure", "nature", "photography"], 800, 5, "morning", false, 3, "Ropeway, zorbing or paragliding (prices vary by activity)."],
    ["jogini", "Manali", "Jogini Falls trek", 32.2767, 77.1858, "Adventure", ["adventure", "nature"], 0, 3, "afternoon", false, 2, "Short forest trail to a waterfall."],
  ]),
  ...mk("jaipur", [
    ["amber", "Old City", "Amber Fort", 26.9855, 75.8513, "Heritage", ["historical", "photography"], 500, 3, "morning", false, 2, "Hilltop fort-palace with mirror work."],
    ["citypalace", "Old City", "City Palace", 26.9258, 75.8237, "Heritage", ["historical", "culture"], 700, 2.5, "morning", true, 1, "Royal residence with museum galleries."],
    ["hawamahal", "Old City", "Hawa Mahal", 26.9239, 75.8267, "Heritage", ["photography", "historical"], 200, 1, "morning", false, 1, "Five-storey honeycomb facade."],
    ["jantar", "Old City", "Jantar Mantar", 26.9247, 75.8246, "Heritage", ["historical", "culture"], 200, 1.5, "afternoon", false, 1, "UNESCO-listed 18th-century observatory."],
    ["johari", "Old City", "Johari Bazaar", 26.9188, 75.8250, "Shopping", ["shopping", "food"], 0, 2.5, "evening", false, 1, "Jewellery, textiles and street food.", true],
    ["nahargarh", "Old City", "Nahargarh Fort sunset", 26.9373, 75.8153, "Heritage", ["photography", "historical"], 200, 2, "evening", false, 1, "City views from the ridge."],
    ["chokhi", "Outskirts", "Chokhi Dhani ethnic village", 26.7790, 75.8430, "Culture", ["culture", "food"], 900, 3, "evening", false, 1, "Folk performances and a Rajasthani thali."],
  ]),
  ...mk("munnar", [
    ["teamuseum", "Munnar", "Tea Museum", 10.0880, 77.0640, "Local", ["food", "culture"], 125, 1.5, "afternoon", true, 1, "History and processing of Munnar tea.", true],
    ["eravikulam", "Munnar", "Eravikulam National Park", 10.1989, 77.0453, "Wildlife", ["wildlife", "nature", "photography"], 300, 3, "morning", false, 2, "Home of the Nilgiri tahr (check closures)."],
    ["mattupetty", "Munnar", "Mattupetty Dam", 10.1080, 77.1220, "Nature", ["nature", "photography"], 100, 2, "afternoon", false, 1, "Reservoir with boating."],
    ["topstation", "Munnar", "Top Station viewpoint", 10.1170, 77.2330, "Nature", ["nature", "photography", "adventure"], 0, 2, "morning", false, 2, "High-altitude view across to Tamil Nadu."],
    ["attukad", "Munnar", "Attukad waterfalls walk", 10.0460, 77.0430, "Nature", ["nature", "adventure"], 0, 2, "afternoon", false, 2, "Falls near the Pallivasal road."],
    ["tealwalk", "Munnar", "Tea estate walk", 10.0900, 77.0600, "Nature", ["nature", "photography"], 0, 2, "evening", false, 1, "Easy evening walk between tea terraces."],
  ]),
  ...mk("rishikesh", [
    ["laxman", "Rishikesh", "Laxman Jhula & Ram Jhula walk", 30.1264, 78.3283, "Culture", ["culture", "photography"], 0, 2, "morning", false, 1, "Iron suspension bridges across the Ganga."],
    ["aarti", "Rishikesh", "Ganga aarti at Triveni Ghat", 30.0997, 78.2947, "Spiritual", ["spirituality", "culture", "photography"], 0, 1.5, "evening", false, 1, "Evening prayer with lamps on the river."],
    ["rafting", "Shivpuri", "River rafting", 30.1380, 78.4140, "Adventure", ["adventure"], 1200, 3, "morning", false, 3, "Guided rapids run (season-dependent)."],
    ["beatles", "Rishikesh", "Beatles Ashram (Chaurasi Kutia)", 30.1045, 78.3150, "Heritage", ["historical", "culture", "photography"], 150, 1.5, "afternoon", false, 1, "Forest ashram with murals."],
    ["neergarh", "Rishikesh", "Neer Garh waterfall", 30.1280, 78.3310, "Nature", ["nature", "adventure"], 30, 2, "afternoon", false, 2, "Short trail to a cascade."],
    ["yoga", "Rishikesh", "Morning yoga & meditation class", 30.1180, 78.3110, "Spiritual", ["spirituality"], 300, 1.5, "morning", true, 1, "Drop-in class at an ashram or studio.", true],
  ]),
  ...mk("mysuru", [
    ["palace", "Mysuru", "Mysore Palace", 12.3052, 76.6552, "Heritage", ["historical", "culture", "photography"], 100, 2.5, "morning", true, 1, "Indo-Saracenic palace, lit up on Sundays."],
    ["chamundi", "Mysuru", "Chamundi Hills temple", 12.2724, 76.6700, "Spiritual", ["spirituality", "nature"], 50, 2, "morning", false, 2, "Hilltop temple with city views."],
    ["brindavan", "Mysuru", "Brindavan Gardens", 12.4244, 76.5722, "Nature", ["photography", "nature"], 100, 2, "evening", false, 1, "Terraced garden below KRS dam."],
    ["devaraja", "Mysuru", "Devaraja Market", 12.3086, 76.6545, "Shopping", ["shopping", "food", "photography"], 0, 1.5, "afternoon", false, 1, "Flowers, spices and sandalwood.", true],
    ["zoo", "Mysuru", "Chamarajendra Zoo", 12.3010, 76.6600, "Wildlife", ["wildlife"], 100, 2.5, "afternoon", false, 1, "One of India's oldest zoos."],
    ["philomena", "Mysuru", "St. Philomena's Church", 12.3098, 76.6573, "Heritage", ["historical", "spirituality"], 0, 1, "afternoon", true, 1, "Neo-Gothic cathedral."],
  ]),
  ...mk("pondicherry", [
    ["promenade", "Pondicherry", "Promenade Beach walk", 11.9340, 79.8330, "Beach", ["beaches"], 0, 2, "evening", false, 1, "Seafront stroll at sunset."],
    ["whitetown", "Pondicherry", "White Town heritage walk", 11.9330, 79.8340, "Heritage", ["culture", "photography", "food"], 0, 2.5, "morning", false, 1, "French-era lanes, cafes and bakeries."],
    ["ashram", "Pondicherry", "Sri Aurobindo Ashram", 11.9350, 79.8335, "Spiritual", ["spirituality", "culture"], 0, 1, "morning", true, 1, "Samadhi and quiet courtyard."],
    ["auroville", "Auroville", "Auroville & Matrimandir viewpoint", 12.0072, 79.8105, "Spiritual", ["spirituality", "culture"], 0, 3, "afternoon", false, 1, "Experimental township (inner chamber needs advance pass)."],
    ["paradise", "Pondicherry", "Paradise Beach boat trip", 11.8745, 79.8143, "Beach", ["beaches", "nature"], 250, 3, "afternoon", false, 1, "Short boat ride to a sandbar beach."],
  ]),
  ...mk("hyderabad", [
    ["charminar", "Old City", "Charminar", 17.3616, 78.4747, "Heritage", ["historical", "photography"], 25, 1.5, "evening", false, 1, "1591 monument with bangle bazaars below."],
    ["chowmahalla", "Old City", "Chowmahalla Palace", 17.3578, 78.4717, "Heritage", ["historical", "culture"], 80, 2, "morning", true, 1, "Nizam-era palace complex."],
    ["laad", "Old City", "Laad Bazaar & biryani", 17.3622, 78.4738, "Local", ["shopping", "food"], 0, 2.5, "evening", false, 1, "Bangles, pearls and Hyderabadi food.", true],
    ["salarjung", "Central", "Salar Jung Museum", 17.3713, 78.4804, "Culture", ["culture", "historical"], 50, 3, "afternoon", true, 1, "Large private art collection turned museum."],
    ["golconda", "West", "Golconda Fort", 17.3833, 78.4011, "Heritage", ["historical", "photography"], 25, 3, "morning", false, 2, "Hilltop fortress with acoustic gate."],
    ["hussainsagar", "Central", "Hussain Sagar & Buddha statue", 17.4239, 78.4738, "Nature", ["nature", "photography"], 150, 2, "evening", false, 1, "Lake with a boat ride to the statue."],
    ["ramoji", "East", "Ramoji Film City", 17.2543, 78.6808, "Entertainment", ["culture", "photography"], 1400, 7, "morning", false, 1, "Large film-studio complex and theme park."],
  ]),
  ...mk("varanasi", [
    ["boat", "Ghats", "Sunrise boat ride on the Ganga", 25.3076, 83.0104, "Spiritual", ["spirituality", "photography", "culture"], 250, 2, "morning", false, 1, "Shared rowing boat past the ghats."],
    ["aarti", "Ghats", "Ganga aarti at Dashashwamedh Ghat", 25.3070, 83.0105, "Spiritual", ["spirituality", "culture", "photography"], 0, 1.5, "evening", false, 1, "Nightly fire ritual."],
    ["kashi", "Ghats", "Kashi Vishwanath Temple", 25.3109, 83.0107, "Spiritual", ["spirituality", "historical"], 0, 2, "morning", true, 1, "Major Shiva temple; expect queues."],
    ["sarnath", "Sarnath", "Sarnath", 25.3811, 83.0214, "Heritage", ["historical", "spirituality"], 100, 3, "afternoon", false, 1, "Buddhist site where the Buddha first taught."],
    ["bharatkala", "BHU", "Bharat Kala Bhavan (BHU)", 25.2677, 82.9913, "Culture", ["culture", "historical"], 50, 2, "afternoon", true, 1, "University museum of miniature paintings."],
    ["kachori", "Ghats", "Kachori gali food walk", 25.3100, 83.0100, "Local", ["food", "culture"], 150, 2, "afternoon", false, 1, "Banarasi chaat, lassi and sweets.", true],
  ]),
];

export const attractionsFor = (destId: string) => ATTRACTIONS.filter((a) => a.destId === destId);
export const getAttraction = (id: string) => ATTRACTIONS.find((a) => a.id === id);
