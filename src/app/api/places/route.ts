import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import type { PlaceLocation, PlacesLookupResponse } from "@/types/salvage";

function buildFallbackPlaces(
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

function classifyPlaceKind(text: string): "ewaste_dropoff" | "repair_shop" {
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

export async function POST(request: NextRequest) {
  try {
    const headerApiKey = request.headers.get("x-gemini-api-key")?.trim() || "";
    const body = (await request.json()) as {
      city?: string;
      latitude?: number;
      longitude?: number;
      boardSummary?: string;
      apiKey?: string;
    };

    const city = String(body.city || "").trim();
    const hasCoords =
      typeof body.latitude === "number" &&
      Number.isFinite(body.latitude) &&
      typeof body.longitude === "number" &&
      Number.isFinite(body.longitude);

    const locationLabel =
      city ||
      (hasCoords
        ? `${body.latitude!.toFixed(3)}, ${body.longitude!.toFixed(3)}`
        : "San Francisco, CA");

    const effectiveApiKey =
      headerApiKey ||
      String(body.apiKey || "").trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      "";

    if (!effectiveApiKey) {
      return NextResponse.json(
        buildFallbackPlaces(
          locationLabel,
          "No Gemini API key configured; loaded demo Maps fallback."
        ),
        { status: 200 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: effectiveApiKey });
    const contextHint = body.boardSummary
      ? ` The user is triaging: ${body.boardSummary}.`
      : "";

    const prompt = hasCoords && !city
      ? `Find up to 6 real, nearby electronics repair shops and certified e-waste / hazardous electronics drop-off recycling centers near coordinates (${body.latitude}, ${body.longitude}).${contextHint} For each location, briefly state whether it handles board repair or hazardous e-waste drop-off.`
      : `Find up to 6 real electronics repair shops and certified e-waste / hazardous electronics drop-off recycling centers in or near "${locationLabel}".${contextHint} For each location, briefly state whether it handles board repair or hazardous e-waste drop-off.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }],
        ...(hasCoords
          ? {
              toolConfig: {
                retrievalConfig: {
                  latLng: {
                    latitude: body.latitude,
                    longitude: body.longitude,
                  },
                },
              },
            }
          : {}),
      },
    });

    const chunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

    const seen = new Set<string>();
    const places: PlaceLocation[] = [];

    for (const chunk of chunks) {
      const m = chunk.maps;
      if (!m || !m.title) continue;
      const key = `${m.placeId || m.title}`.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const snippet =
        m.text ||
        m.placeAnswerSources?.reviewSnippets?.[0]?.reviewId ||
        "Verified via Google Maps grounding";

      places.push({
        title: m.title,
        kind: classifyPlaceKind(`${m.title} ${m.text || ""}`),
        addressOrNote:
          typeof snippet === "string" && snippet.trim()
            ? snippet.trim()
            : "Verified local repair / recycling facility on Google Maps.",
        uri:
          m.uri ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            m.title
          )}`,
        placeId: m.placeId,
      });
    }

    if (places.length === 0) {
      return NextResponse.json(
        buildFallbackPlaces(
          locationLabel,
          "Maps grounding returned no place chunks for this query; loaded fallback links."
        ),
        { status: 200 }
      );
    }

    const result: PlacesLookupResponse = {
      queryLocation: locationLabel,
      summary:
        response.text?.trim() ||
        `Found ${places.length} repair shops and e-waste drop-off facilities near ${locationLabel}.`,
      places,
      sourceMode: "google-maps-grounding",
    };

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : "Google Maps grounding unavailable";
    return NextResponse.json(
      buildFallbackPlaces("your area", `Maps grounding fallback (${reason}).`),
      { status: 200 }
    );
  }
}
