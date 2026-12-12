export type SalvageCategory = "reusable" | "hazardous" | "recyclable_metal";

export interface SalvageComponent {
  id?: string;
  name: string;
  category: SalvageCategory;
  /** Normalized bounding box [ymin, xmin, ymax, xmax] in 0..1000 space */
  box_2d: [number, number, number, number];
  conditionNote: string;
  reusePotential: string;
  safetyWarning: string;
}

export interface SalvageAnalysis {
  deviceSummary: string;
  estimatedDivertedGrams: number;
  components: SalvageComponent[];
  diyProjectIdeas: string[];
  safeTeardownSteps: string[];
  sourceMode?: "gemini-live" | "cached-fallback";
  analyzedAt?: string;
}

export interface SampleBoardPreset {
  id: string;
  title: string;
  subtitle: string;
  imagePath: string;
  badge: string;
  estimatedGrams: number;
  fallbackAnalysis: SalvageAnalysis;
}

export interface SessionImpactStats {
  totalGramsDiverted: number;
  hazardsIsolated: number;
  reusablePartsSaved: number;
  metalPartsRecovered: number;
  boardsTriaged: number;
}

export interface SalvageBinItem {
  binId: string;
  name: string;
  category: SalvageCategory;
  sourceBoard: string;
  conditionNote: string;
  reusePotential: string;
  safetyWarning: string;
  box_2d: [number, number, number, number];
  savedAt: string;
}

export interface PlaceLocation {
  title: string;
  kind: "ewaste_dropoff" | "repair_shop";
  addressOrNote: string;
  uri: string;
  placeId?: string;
}

export interface PlacesLookupResponse {
  queryLocation: string;
  summary: string;
  places: PlaceLocation[];
  sourceMode: "google-maps-grounding" | "cached-fallback";
  fallbackReason?: string;
}
