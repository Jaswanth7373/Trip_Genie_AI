import type { Destination } from "@/data/destinations";
import type { ResolvedDestination } from "@/lib/destinations/resolve";

export interface DestinationMedia {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  sourceUrl: string;
}

export const DESTINATION_MEDIA: Record<string, DestinationMedia> = {
  kerala: {
    src: "/destinations/kerala.jpg",
    alt: "Traditional houseboats moored along palm-lined Alleppey backwaters in Kerala",
    caption: "Alleppey Backwaters",
    credit: "Paul Arps · Wikimedia Commons (CC BY 2.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Houseboat_on_Alleppey_backwaters_(Kerala,_India_2023)_(52703799657).jpg",
  },
  goa: {
    src: "/destinations/goa.jpg",
    alt: "Palolem Beach bay with palm-covered headland and fishing boat in South Goa",
    caption: "Palolem Beach",
    credit: "Mahabalaindia · Wikimedia Commons (CC BY-SA 4.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Palolem_Beach,_south_Goa.jpg",
  },
  coorg: {
    src: "/destinations/coorg.jpg",
    alt: "Cascading Abbey Falls surrounded by lush Western Ghats forest in Coorg",
    caption: "Abbey Falls, Kodagu",
    credit: "Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Abbey_falls_coorg.jpg",
  },
  ooty: {
    src: "/destinations/ooty.jpg",
    alt: "Misty Nilgiri hills and emerald tea gardens in Ooty",
    caption: "Nilgiri Tea Gardens",
    credit: "PiolAtif · Wikimedia Commons (CC BY-SA 4.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Tea_garden_ooty_nilgiris,_india.jpg",
  },
  manali: {
    src: "/destinations/manali.jpg",
    alt: "Snow-dusted Himalayan peaks and pine valley in Manali, Himachal Pradesh",
    caption: "Himalayan Valley View",
    credit: "Adam Jones · Wikimedia Commons (CC BY-SA 2.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Valley_View_-_Manali_-_Himachal_Pradesh_-_India_-_02_(26341492270).jpg",
  },
  jaipur: {
    src: "/destinations/jaipur.jpg",
    alt: "Pink sandstone facade of Hawa Mahal in Jaipur, Rajasthan",
    caption: "Hawa Mahal, Pink City",
    credit: "Chainwit. · Wikimedia Commons (CC BY-SA 4.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hawa_Mahal_east_facade_(14-07-2022).jpg",
  },
  munnar: {
    src: "/destinations/munnar.jpg",
    alt: "Terraced green tea estates stretching across Munnar hills",
    caption: "Munnar Tea Estates",
    credit: "Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Tea_Estate_Munnar.jpg",
  },
  rishikesh: {
    src: "/destinations/rishikesh.jpg",
    alt: "Lakshman Jhula suspension bridge spanning the Ganga river in Rishikesh",
    caption: "Lakshman Jhula & Ganga",
    credit: "McKay Savage · Wikimedia Commons (CC BY 2.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Rishikesh,_Lakshman_Jhula.jpg",
  },
  mysuru: {
    src: "/destinations/mysuru.jpg",
    alt: "Grand Indo-Saracenic facade of Mysore Palace in morning light",
    caption: "Mysore Palace",
    credit: "Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Mysore_Palace_Morning.jpg",
  },
  pondicherry: {
    src: "/destinations/pondicherry.jpg",
    alt: "Golden geodesic dome of Matrimandir in Auroville near Pondicherry",
    caption: "Auroville, Pondicherry",
    credit: "Wikimedia Commons",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Matrimandir_Auroville_Pondicherry.jpg",
  },
  hyderabad: {
    src: "/destinations/hyderabad.jpg",
    alt: "Historic arches and minarets of Charminar in Hyderabad",
    caption: "Charminar, Old City",
    credit: "TheAafi · Wikimedia Commons (CC BY-SA 4.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Charminar,_Hyderabad,_11-12-2022.jpg",
  },
  varanasi: {
    src: "/destinations/varanasi.jpg",
    alt: "Wooden boats and historic stone ghats along the Ganga river in Varanasi",
    caption: "Ganga Ghats, Kashi",
    credit: "Vyacheslav Argenberg · Wikimedia Commons (CC BY 4.0)",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Varanasi,_India,_Ganges_River,_ghats,_temples_and_embankments.jpg",
  },
};

/** Local Wikimedia Commons photograph path (or custom Wikimedia URL) for a destination. */
export const destImage = (d: Destination | ResolvedDestination | string): string => {
  if (typeof d !== "string" && "isCustom" in d && d.isCustom) {
    return d.imageUrl ?? "";
  }
  const id = typeof d === "string" ? d : d.id;
  return DESTINATION_MEDIA[id]?.src ?? "";
};

export const destMedia = (d: Destination | ResolvedDestination | string): DestinationMedia | undefined => {
  if (typeof d !== "string" && "isCustom" in d && d.isCustom) {
    if (!d.imageUrl) return undefined;
    return {
      src: d.imageUrl,
      alt: `${d.name}${d.state !== "Custom location" ? `, ${d.state}` : ""}`,
      caption: d.name,
      credit: "Wikipedia / Wikimedia Commons",
      sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(d.name.replace(/\s+/g, "_"))}`,
    };
  }
  const id = typeof d === "string" ? d : d.id;
  return DESTINATION_MEDIA[id];
};
