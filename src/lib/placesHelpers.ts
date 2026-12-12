import type { PlaceLocation, PlacesLookupResponse } from "@/types/salvage";

export function classifyPlaceKind(
  text: string
): "ewaste_dropoff" | "repair_shop" {
  const lower = text.toLowerCase();
  if (
    /recycl|waste|ewaste|e-waste|scrap|disposal|drop-off|dropoff|hazardous|transfer station/.test(
      lower
    )
  ) {
    return "ewaste_dropoff";
  }
  return "repair_shop";
}

export function buildFallbackPlaces(
  locationLabel: string,
  reason?: string
): PlacesLookupResponse {
  const encodedLoc = encodeURIComponent(locationLabel);
  const places: PlaceLocation[] = [
    {
      title: `Certified E-Waste & Hazardous Capacitor Drop-Off (${locationLabel})`,
      kind: "ewaste_dropoff",
      addressOrNote:
        "Accepts vented electrolytic capacitors, lithium coin cells, populated FR4 PCBs, and R2/e-Stewards certified e-scrap.",
      uri: `https://www.google.com/maps/search/certified+e-waste+recycling+center+near+${encodedLoc}`,
    },
    {
      title: `Circuit & Micro-Soldering Repair Collective (${locationLabel})`,
      kind: "repair_shop",
      addressOrNote:
        "Board-level electronics repair shop & community repair café for donor ICs, hot-air rework, and SMD salvage.",
      uri: `https://www.google.com/maps/search/electronics+board+repair+shop+near+${encodedLoc}`,
    },
    {
      title: `Municipal Household Hazardous Waste Facility (${locationLabel})`,
      kind: "ewaste_dropoff",
      addressOrNote:
        "Safe disposal for high-voltage PSU bulk capacitors, swollen Li-ion packs, and lead-bearing solder waste.",
      uri: `https://www.google.com/maps/search/household+hazardous+waste+electronics+drop+off+near+${encodedLoc}`,
    },
    {
      title: `Maker Space & Hardware Reuse Hub (${locationLabel})`,
      kind: "repair_shop",
      addressOrNote:
        "Accepts clean reusable microcontrollers, RF connectors, heatsinks, and copper inductors for community builds.",
      uri: `https://www.google.com/maps/search/makerspace+electronics+repair+near+${encodedLoc}`,
    },
  ];

  return {
    queryLocation: locationLabel,
    summary: `Showing curated e-waste recycling & board repair search links for ${locationLabel}. Add a Gemini API key with Google Maps grounding enabled for live verified business listings.`,
    places,
    sourceMode: "cached-fallback",
    fallbackReason: reason,
  };
}
