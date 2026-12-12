import type {
  SalvageAnalysis,
  SalvageBinItem,
  SalvageCategory,
} from "@/types/salvage";

export const CATEGORY_META: Record<
  SalvageCategory,
  {
    label: string;
    shortLabel: string;
    hex: string;
    emissiveHex: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    ringClass: string;
    description: string;
  }
> = {
  reusable: {
    label: "Reusable Component",
    shortLabel: "Reusable",
    hex: "#10B981",
    emissiveHex: "#059669",
    bgClass: "bg-emerald-500/15",
    textClass: "text-emerald-300",
    borderClass: "border-emerald-500/40",
    ringClass: "ring-emerald-400/50",
    description: "Functional or salvageable silicon, headers, connectors & passives",
  },
  hazardous: {
    label: "Hazardous Part",
    shortLabel: "Hazardous",
    hex: "#EF4444",
    emissiveHex: "#DC2626",
    bgClass: "bg-red-500/15",
    textClass: "text-red-300",
    borderClass: "border-red-500/40",
    ringClass: "ring-red-400/50",
    description: "High-voltage capacitors, lithium cells, leaded solder or toxic elements",
  },
  recyclable_metal: {
    label: "Recyclable Metal / Copper",
    shortLabel: "Metal / Cu",
    hex: "#F59E0B",
    emissiveHex: "#D97706",
    bgClass: "bg-amber-500/15",
    textClass: "text-amber-300",
    borderClass: "border-amber-500/40",
    ringClass: "ring-amber-400/50",
    description: "RF shields, heatsinks, gold-plated pins, copper coils & transformers",
  },
};

export function normalizeBox2d(
  raw: unknown
): [number, number, number, number] {
  if (!Array.isArray(raw) || raw.length < 4) {
    return [350, 350, 550, 550];
  }
  const nums = raw.slice(0, 4).map((v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 500;
    return Math.max(0, Math.min(1000, Math.round(n)));
  });
  let [ymin, xmin, ymax, xmax] = nums;
  if (ymin > ymax) [ymin, ymax] = [ymax, ymin];
  if (xmin > xmax) [xmin, xmax] = [xmax, xmin];
  if (ymax - ymin < 30) {
    const mid = Math.min(970, Math.max(30, Math.round((ymin + ymax) / 2)));
    ymin = mid - 25;
    ymax = mid + 25;
  }
  if (xmax - xmin < 30) {
    const mid = Math.min(970, Math.max(30, Math.round((xmin + xmax) / 2)));
    xmin = mid - 25;
    xmax = mid + 25;
  }
  return [ymin, xmin, ymax, xmax];
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSalvageCsv(
  analysis: SalvageAnalysis,
  boardTitle: string
): string {
  const headers = [
    "Board",
    "Device Summary",
    "Estimated Diverted (g)",
    "Component #",
    "Component Name",
    "Category",
    "box_2d [ymin,xmin,ymax,xmax]",
    "Condition Note",
    "Reuse Potential",
    "Safety Warning",
  ];

  const rows = analysis.components.map((comp, idx) => [
    boardTitle,
    analysis.deviceSummary,
    analysis.estimatedDivertedGrams,
    idx + 1,
    comp.name,
    CATEGORY_META[comp.category]?.label ?? comp.category,
    `[${comp.box_2d.join(", ")}]`,
    comp.conditionNote,
    comp.reusePotential,
    comp.safetyWarning,
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];

  return lines.join("\r\n");
}

export function buildSalvageBinCsv(items: SalvageBinItem[]): string {
  const headers = [
    "Bin ID",
    "Component Name",
    "Category",
    "Source Board",
    "box_2d [ymin,xmin,ymax,xmax]",
    "Condition Note",
    "Reuse Potential",
    "Safety Warning",
    "Saved At",
  ];

  const rows = items.map((item) => [
    item.binId,
    item.name,
    CATEGORY_META[item.category]?.label ?? item.category,
    item.sourceBoard,
    `[${item.box_2d.join(", ")}]`,
    item.conditionNote,
    item.reusePotential,
    item.safetyWarning,
    item.savedAt,
  ]);

  return [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\r\n");
}
