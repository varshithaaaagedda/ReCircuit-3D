"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  BookmarkCheck,
  BookmarkPlus,
  Box,
  CheckCircle2,
  Cpu,
  Download,
  Hammer,
  KeyRound,
  Leaf,
  Loader2,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Play,
  QrCode,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { SAMPLE_BOARDS } from "@/data/sampleBoards";
import {
  buildSalvageBinCsv,
  buildSalvageCsv,
  CATEGORY_META,
} from "@/lib/salvageTheme";
import type {
  SalvageAnalysis,
  SalvageBinItem,
  SalvageCategory,
  SalvageComponent,
  SampleBoardPreset,
  SessionImpactStats,
} from "@/types/salvage";
import ApiKeyModal from "./ApiKeyModal";
import DemoTourOverlay, {
  type DemoTourTimelineCallbacks,
} from "./DemoTourOverlay";
import Pcb2DXrayOverlay from "./Pcb2DXrayOverlay";
import PlacesLocatorPanel, {
  type PlacesLocatorHandle,
} from "./PlacesLocatorPanel";
import QrStickerModal from "./QrStickerModal";
import SalvageBinDrawer from "./SalvageBinDrawer";

const Pcb3DViewer = dynamic(() => import("./Pcb3DViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#070B14]">
      <div className="flex flex-col items-center gap-3 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
        <span className="font-mono text-[11px] tracking-wider uppercase text-emerald-300/80">
          Initializing 3D Stage...
        </span>
      </div>
    </div>
  ),
});

const IMPACT_STORAGE_KEY = "recircuit3d_session_impact_v1";
const API_KEY_STORAGE_KEY = "recircuit3d_gemini_api_key_v1";
const SALVAGE_BIN_STORAGE_KEY = "recircuit3d_salvage_bin_v1";

const EMPTY_IMPACT: SessionImpactStats = {
  totalGramsDiverted: 0,
  hazardsIsolated: 0,
  reusablePartsSaved: 0,
  metalPartsRecovered: 0,
  boardsTriaged: 0,
};

const STORAGE_CHANGE_EVENT = "recircuit3d-storage-change";
const SERVER_EMPTY_IMPACT_JSON = JSON.stringify(EMPTY_IMPACT);

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_CHANGE_EVENT, callback);
  };
}

function getImpactSnapshot(): string {
  try {
    return localStorage.getItem(IMPACT_STORAGE_KEY) ?? SERVER_EMPTY_IMPACT_JSON;
  } catch {
    return SERVER_EMPTY_IMPACT_JSON;
  }
}

function getApiKeySnapshot(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getSalvageBinSnapshot(): string {
  try {
    return localStorage.getItem(SALVAGE_BIN_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export default function ReCircuitApp() {
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);
  const [activeBoardTitle, setActiveBoardTitle] = useState<string>(
    "Reference PCB Twin"
  );
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SalvageAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);

  const [categoryFilter, setCategoryFilter] = useState<
    "all" | SalvageCategory
  >("all");
  const [inspectorTab, setInspectorTab] = useState<
    "components" | "diy" | "teardown" | "locator"
  >("components");
  const [heroTab, setHeroTab] = useState<"guide" | "locator">("guide");

  const [leftOpenOverride, setLeftOpenOverride] = useState<boolean | null>(
    null
  );
  const [rightOpenOverride, setRightOpenOverride] = useState<boolean | null>(
    null
  );
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const [toast, setToast] = useState<{
    id: number;
    kind: "success" | "error" | "info";
    title: string;
    detail?: string;
    showKeyAction?: boolean;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [preferLiveOnSamples, setPreferLiveOnSamples] = useState(false);
  const [serverKeyConfigured, setServerKeyConfigured] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [binDrawerOpen, setBinDrawerOpen] = useState(false);
  const [qrModalItem, setQrModalItem] = useState<SalvageBinItem | null>(null);

  const [explodeHeight, setExplodeHeight] = useState<number>(0);
  const [xrayMode, setXrayMode] = useState<boolean>(false);
  const [demoTourActive, setDemoTourActive] = useState<boolean>(false);
  const [demoTourRunId, setDemoTourRunId] = useState<number>(0);
  const [demoAutoRotate, setDemoAutoRotate] = useState<boolean>(false);

  const locatorRef = useRef<PlacesLocatorHandle | null>(null);

  const impactJson = useSyncExternalStore(
    subscribeStorage,
    getImpactSnapshot,
    () => SERVER_EMPTY_IMPACT_JSON
  );
  const userApiKey = useSyncExternalStore(
    subscribeStorage,
    getApiKeySnapshot,
    () => ""
  );
  const salvageBinJson = useSyncExternalStore(
    subscribeStorage,
    getSalvageBinSnapshot,
    () => "[]"
  );

  const impactStats = useMemo<SessionImpactStats>(() => {
    try {
      const parsed = JSON.parse(impactJson) as Partial<SessionImpactStats>;
      return {
        totalGramsDiverted: Number(parsed.totalGramsDiverted) || 0,
        hazardsIsolated: Number(parsed.hazardsIsolated) || 0,
        reusablePartsSaved: Number(parsed.reusablePartsSaved) || 0,
        metalPartsRecovered: Number(parsed.metalPartsRecovered) || 0,
        boardsTriaged: Number(parsed.boardsTriaged) || 0,
      };
    } catch {
      return EMPTY_IMPACT;
    }
  }, [impactJson]);

  const salvageBinItems = useMemo<SalvageBinItem[]>(() => {
    try {
      const parsed = JSON.parse(salvageBinJson);
      return Array.isArray(parsed) ? (parsed as SalvageBinItem[]) : [];
    } catch {
      return [];
    }
  }, [salvageBinJson]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const showToast = useCallback(
    (
      kind: "success" | "error" | "info",
      title: string,
      detail?: string,
      showKeyAction = false
    ) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), kind, title, detail, showKeyAction });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 5500);
    },
    []
  );

  useEffect(() => {
    fetch("/api/analyze")
      .then((res) => res.json())
      .then((data: { serverKeyConfigured?: boolean }) => {
        setServerKeyConfigured(Boolean(data.serverKeyConfigured));
      })
      .catch(() => {
        // Ignore non-fatal capability check
      });

    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedIndex !== null && inspectorTab === "components") {
      const el = cardRefs.current[selectedIndex];
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [selectedIndex, inspectorTab]);

  const recordImpact = useCallback(
    (result: SalvageAnalysis) => {
      const hazards = result.components.filter(
        (c) => c.category === "hazardous"
      ).length;
      const reusable = result.components.filter(
        (c) => c.category === "reusable"
      ).length;
      const metal = result.components.filter(
        (c) => c.category === "recyclable_metal"
      ).length;

      const next: SessionImpactStats = {
        totalGramsDiverted:
          impactStats.totalGramsDiverted + (result.estimatedDivertedGrams || 0),
        hazardsIsolated: impactStats.hazardsIsolated + hazards,
        reusablePartsSaved: impactStats.reusablePartsSaved + reusable,
        metalPartsRecovered: impactStats.metalPartsRecovered + metal,
        boardsTriaged: impactStats.boardsTriaged + 1,
      };

      try {
        localStorage.setItem(IMPACT_STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    [impactStats]
  );

  const handleSaveApiKey = (newKey: string) => {
    try {
      if (newKey) {
        localStorage.setItem(API_KEY_STORAGE_KEY, newKey);
      } else {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
      }
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectSample = useCallback(
    async (preset: SampleBoardPreset, forceInstant = false) => {
      setErrorBanner(null);
      setNoticeBanner(null);
      setIsAnalyzing(true);
      setActiveSampleId(preset.id);
      setActiveBoardTitle(preset.title);
      setActiveImageUrl(preset.imagePath);
      setSelectedIndex(null);
      setHoveredIndex(null);
      setCategoryFilter("all");
      setInspectorTab("components");
      setCameraResetNonce((n) => n + 1);

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (userApiKey) {
          headers["x-gemini-api-key"] = userApiKey;
        }

        const res = await fetch("/api/analyze", {
          method: "POST",
          headers,
          body: JSON.stringify({
            sampleId: preset.id,
            forceLive: forceInstant ? false : preferLiveOnSamples,
          }),
        });

        const data = (await res.json()) as SalvageAnalysis & {
          fallbackReason?: string;
          message?: string;
        };

        if (!res.ok) {
          throw new Error(data.message || "Sample analysis failed.");
        }

        setAnalysis(data);
        recordImpact(data);
        if (data.fallbackReason) {
          setNoticeBanner(data.fallbackReason);
        }
        if (
          !forceInstant &&
          typeof window !== "undefined" &&
          window.innerWidth < 1024
        ) {
          setLeftOpenOverride(false);
          setRightOpenOverride(false);
          showToast(
            "success",
            `${preset.title} loaded`,
            `${data.components.length} 3D pedestals mapped. Tap Inspector for details.`
          );
        } else {
          setRightOpenOverride(true);
        }
      } catch (err) {
        setAnalysis(preset.fallbackAnalysis);
        recordImpact(preset.fallbackAnalysis);
        setNoticeBanner(
          err instanceof Error
            ? `${err.message} Loaded offline sample telemetry.`
            : "Loaded offline sample telemetry."
        );
        showToast(
          "info",
          "Loaded offline sample telemetry",
          "All 3D pedestals and teardown steps remain available."
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [preferLiveOnSamples, recordImpact, showToast, userApiKey]
  );

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      const msg = "Please upload a valid image file (PNG, JPG, or WebP).";
      setErrorBanner(msg);
      showToast("error", "Unsupported file format", msg);
      return;
    }

    setErrorBanner(null);
    setNoticeBanner(null);
    setIsAnalyzing(true);
    setActiveSampleId(null);
    setActiveBoardTitle(file.name.replace(/\.[^.]+$/, "") || "Uploaded PCB");
    setSelectedIndex(null);
    setHoveredIndex(null);
    setCategoryFilter("all");
    setInspectorTab("components");
    setCameraResetNonce((n) => n + 1);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setLeftOpenOverride(false);
    }
    setRightOpenOverride(true);

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;
    setActiveImageUrl(previewUrl);

    try {
      const formData = new FormData();
      formData.append("image", file);
      if (userApiKey) {
        formData.append("apiKey", userApiKey);
      }

      const headers: Record<string, string> = {};
      if (userApiKey) {
        headers["x-gemini-api-key"] = userApiKey;
      }

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: formData,
      });

      const data = (await res.json()) as SalvageAnalysis & {
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        const needsKey =
          data.error === "MISSING_API_KEY" ||
          data.error === "INVALID_API_KEY" ||
          data.error === "RATE_LIMITED";
        if (data.error === "MISSING_API_KEY") {
          setApiKeyModalOpen(true);
        }
        const msg = data.message || "Failed to analyze uploaded board.";
        showToast(
          "error",
          data.error === "RATE_LIMITED"
            ? "Gemini Rate Limit Reached"
            : "Board Analysis Failed",
          msg,
          needsKey
        );
        throw new Error(msg);
      }

      setAnalysis(data);
      recordImpact(data);
      showToast(
        "success",
        "3D Triage Complete",
        `Mapped ${data.components.length} components (~${data.estimatedDivertedGrams}g diverted).`
      );
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setRightOpenOverride(false);
      } else {
        setRightOpenOverride(true);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to analyze board image with Gemini.";
      setErrorBanner(msg);
      if (!toast) {
        showToast("error", "Analysis Interrupted", msg, true);
      }
      setAnalysis(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReturnToHero = useCallback(() => {
    setActiveImageUrl(null);
    setActiveSampleId(null);
    setActiveBoardTitle("Reference PCB Twin");
    setAnalysis(null);
    setSelectedIndex(null);
    setHoveredIndex(null);
    setErrorBanner(null);
    setNoticeBanner(null);
    setCameraResetNonce((n) => n + 1);
  }, []);

  const handleExportCsv = () => {
    if (!analysis) return;
    const csv = buildSalvageCsv(analysis, activeBoardTitle);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = activeBoardTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `recircuit-3d-${slug || "manifest"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleResetImpact = () => {
    try {
      localStorage.removeItem(IMPACT_STORAGE_KEY);
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const persistSalvageBin = useCallback((nextItems: SalvageBinItem[]) => {
    try {
      localStorage.setItem(SALVAGE_BIN_STORAGE_KEY, JSON.stringify(nextItems));
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const findSavedBinItem = useCallback(
    (comp: SalvageComponent) =>
      salvageBinItems.find(
        (item) =>
          item.name === comp.name && item.sourceBoard === activeBoardTitle
      ),
    [salvageBinItems, activeBoardTitle]
  );

  const handleSaveToBin = useCallback(
    (comp: SalvageComponent): SalvageBinItem => {
      const existing = findSavedBinItem(comp);
      if (existing) return existing;
      const newItem: SalvageBinItem = {
        binId: `BIN-${Date.now().toString(36).toUpperCase()}-${Math.random()
          .toString(36)
          .slice(2, 6)
          .toUpperCase()}`,
        name: comp.name,
        category: comp.category,
        sourceBoard: activeBoardTitle,
        conditionNote: comp.conditionNote,
        reusePotential: comp.reusePotential,
        safetyWarning: comp.safetyWarning,
        box_2d: comp.box_2d,
        savedAt: new Date().toISOString(),
      };
      const saved = !findSavedBinItem(comp);
      persistSalvageBin([newItem, ...salvageBinItems]);
      if (saved) {
        showToast("success", "Saved to Salvage Bin", comp.name);
      }
      return newItem;
    },
    [
      activeBoardTitle,
      findSavedBinItem,
      persistSalvageBin,
      salvageBinItems,
      showToast,
    ]
  );

  const handleRemoveFromBin = (binId: string) => {
    persistSalvageBin(salvageBinItems.filter((item) => item.binId !== binId));
  };

  const handleClearBin = () => {
    persistSalvageBin([]);
  };

  const handleExportBinCsv = () => {
    if (salvageBinItems.length === 0) return;
    const csv = buildSalvageBinCsv(salvageBinItems);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "recircuit-3d-salvage-bin.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleOpenLocator = useCallback(() => {
    setRightOpenOverride(true);
    if (analysis) {
      setInspectorTab("locator");
    } else {
      setHeroTab("locator");
    }
  }, [analysis]);

  const handleSelectComponent = (idx: number | null) => {
    setSelectedIndex(idx);
    if (idx !== null) {
      setInspectorTab("components");
      setRightOpenOverride(true);
    }
  };

  const handleStartDemoTour = () => {
    setApiKeyModalOpen(false);
    setBinDrawerOpen(false);
    setQrModalItem(null);
    setToast(null);
    setDemoTourRunId((id) => id + 1);
    setDemoTourActive(true);
  };

  const tourCallbacks = useMemo<DemoTourTimelineCallbacks>(
    () => ({
      onScene1Hero: () => {
        setViewMode("3d");
        setQrModalItem(null);
        setBinDrawerOpen(false);
        setExplodeHeight(0);
        setXrayMode(false);
        setDemoAutoRotate(true);
        setHeroTab("guide");
        handleReturnToHero();
        if (typeof window !== "undefined" && window.innerWidth >= 1024) {
          setLeftOpenOverride(true);
          setRightOpenOverride(true);
        } else {
          setLeftOpenOverride(false);
          setRightOpenOverride(false);
        }
      },
      onScene2RouterBoard: () => {
        setDemoAutoRotate(false);
        setViewMode("3d");
        void handleSelectSample(SAMPLE_BOARDS[0], true);
      },
      onScene2FocusPedestal: (idx) => {
        setInspectorTab("components");
        setCategoryFilter("all");
        setSelectedIndex(idx);
      },
      onScene3ResetAndPrepare: () => {
        setSelectedIndex(null);
        setCameraResetNonce((n) => n + 1);
      },
      onScene3ExplodeHeight: (height) => {
        setExplodeHeight(height);
      },
      onScene3XrayOn: () => {
        setXrayMode(true);
      },
      onScene4HazardInspect: () => {
        setXrayMode(false);
        setExplodeHeight(0);
        setInspectorTab("components");
        setCategoryFilter("all");
        setRightOpenOverride(true);
        setSelectedIndex(0);
      },
      onScene4TeardownSteps: () => {
        setInspectorTab("teardown");
      },
      onScene5SaveAndOpenQr: () => {
        setInspectorTab("components");
        setSelectedIndex(1);
        const routerPreset = SAMPLE_BOARDS[0];
        const reusablePart = routerPreset.fallbackAnalysis.components[1];
        const newItem: SalvageBinItem = {
          binId: `BIN-DEMO-${Date.now().toString(36).toUpperCase()}`,
          name: reusablePart.name,
          category: reusablePart.category,
          sourceBoard: routerPreset.title,
          conditionNote: reusablePart.conditionNote,
          reusePotential: reusablePart.reusePotential,
          safetyWarning: reusablePart.safetyWarning,
          box_2d: reusablePart.box_2d,
          savedAt: new Date().toISOString(),
        };
        const alreadySaved = salvageBinItems.find(
          (i) =>
            i.name === reusablePart.name &&
            i.sourceBoard === routerPreset.title
        );
        if (!alreadySaved) {
          persistSalvageBin([newItem, ...salvageBinItems]);
          setQrModalItem(newItem);
        } else {
          setQrModalItem(alreadySaved);
        }
      },
      onScene6LocatorAndImpact: () => {
        setQrModalItem(null);
        setSelectedIndex(null);
        setExplodeHeight(0);
        setXrayMode(false);
        setCameraResetNonce((n) => n + 1);
        setLeftOpenOverride(true);
        setRightOpenOverride(true);
        setInspectorTab("locator");
        window.setTimeout(() => {
          locatorRef.current?.searchCity("San Francisco, CA");
        }, 160);
      },
      onTourComplete: () => {
        setDemoAutoRotate(false);
      },
    }),
    [handleReturnToHero, handleSelectSample, persistSalvageBin, salvageBinItems]
  );

  const categoryCounts = useMemo(() => {
    const counts = { reusable: 0, hazardous: 0, recyclable_metal: 0 };
    if (!analysis) return counts;
    for (const c of analysis.components) {
      if (c.category in counts) {
        counts[c.category]++;
      }
    }
    return counts;
  }, [analysis]);

  const hazardousComponents = useMemo(
    () =>
      analysis
        ? analysis.components.filter((c) => c.category === "hazardous")
        : [],
    [analysis]
  );

  const filteredEntries = useMemo(() => {
    if (!analysis) return [];
    return analysis.components
      .map((component, index) => ({ component, index }))
      .filter(({ component }) =>
        categoryFilter === "all" ? true : component.category === categoryFilter
      );
  }, [analysis, categoryFilter]);

  const hasAnyKey = Boolean(userApiKey || serverKeyConfigured);
  const isLeftVisible = leftOpenOverride !== false;
  const isRightVisible = rightOpenOverride !== false;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070B14] text-slate-100 select-none">
      {/* FULL-VIEWPORT 3D / 2D STAGE */}
      <main className="absolute inset-0">
        {viewMode === "3d" ? (
          <Pcb3DViewer
            imageUrl={activeImageUrl}
            components={analysis?.components ?? []}
            selectedIndex={selectedIndex}
            hoveredIndex={hoveredIndex}
            onSelectComponent={handleSelectComponent}
            onHoverComponent={setHoveredIndex}
            onOpenLocator={handleOpenLocator}
            cameraResetNonce={cameraResetNonce}
            isAnalyzing={isAnalyzing}
            explodeHeight={explodeHeight}
            onExplodeHeightChange={setExplodeHeight}
            xrayMode={xrayMode}
            onXrayModeChange={setXrayMode}
            autoRotate={demoAutoRotate}
          />
        ) : (
          <Pcb2DXrayOverlay
            imageUrl={activeImageUrl}
            components={analysis?.components ?? []}
            selectedIndex={selectedIndex}
            hoveredIndex={hoveredIndex}
            onSelectComponent={handleSelectComponent}
            onHoverComponent={setHoveredIndex}
            isAnalyzing={isAnalyzing}
          />
        )}
      </main>

      {/* UNIFIED 56px MINIMAL TOP BAR */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#070B14]/70 px-4 backdrop-blur-xl">
        {/* Left: Clean wordmark + icon */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-500/15">
            <Cpu className="h-4 w-4 text-emerald-400" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-slate-100">
            ReCircuit 3D
          </span>
        </div>

        {/* Center: Compact segmented toggle */}
        <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.04] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("3d")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewMode === "3d"
                ? "bg-white/15 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>3D Twin</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("2d")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewMode === "2d"
                ? "bg-white/15 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>2D X-Ray</span>
          </button>
        </div>

        {/* Right: Subtle icon/text actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (demoTourActive) {
                setDemoAutoRotate(false);
                setDemoTourActive(false);
              } else {
                handleStartDemoTour();
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              demoTourActive
                ? "border-red-500/40 bg-red-500/15 text-red-200 hover:bg-red-500/25"
                : "border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
            }`}
          >
            <Play className="h-3 w-3 fill-current" />
            <span className="hidden md:inline">
              {demoTourActive ? "Stop Demo" : "Play Demo Tour"}
            </span>
          </button>

          {activeImageUrl && (
            <button
              type="button"
              onClick={handleReturnToHero}
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Hero PCB</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setBinDrawerOpen(true)}
            title="Open Salvage Bin inventory"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Archive className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden md:inline">Bin</span>
            <span className="font-mono text-[10px] text-emerald-300">
              {salvageBinItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setApiKeyModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                hasAnyKey ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">API Key</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!analysis}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              analysis
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                : "cursor-not-allowed border-white/5 text-slate-500"
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </header>

      {/* LIVE ANALYSIS SCANNING HUD PILL */}
      <AnimatePresence>
        {isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="pointer-events-none fixed inset-x-0 top-[4.25rem] z-30 flex justify-center px-4"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-[#070B14]/85 px-4 py-1.5 text-xs font-medium text-cyan-200 shadow-2xl backdrop-blur-xl">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
              <span>Scanning PCB with gemini-3.8-flash...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GRACEFUL TOAST NOTIFICATIONS */}
      <AnimatePresence>
        {toast && !isAnalyzing && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            className="pointer-events-none fixed inset-x-0 top-[4.25rem] z-40 flex justify-center px-4"
          >
            <div
              className={`pointer-events-auto flex max-w-md items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-xl ${
                toast.kind === "error"
                  ? "border-red-500/45 bg-[#120911]/90 text-red-100"
                  : toast.kind === "success"
                  ? "border-emerald-500/45 bg-[#071411]/90 text-emerald-100"
                  : "border-cyan-500/40 bg-[#070F1A]/90 text-slate-100"
              }`}
            >
              {toast.kind === "error" ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              ) : toast.kind === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              )}
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{toast.title}</div>
                {toast.detail && (
                  <p className="mt-0.5 text-[11px] leading-snug opacity-85">
                    {toast.detail}
                  </p>
                )}
                {toast.showKeyAction && (
                  <button
                    type="button"
                    onClick={() => {
                      setToast(null);
                      setApiKeyModalOpen(true);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-white/20"
                  >
                    <KeyRound className="h-3 w-3" />
                    <span>Set Gemini API Key</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="rounded p-0.5 opacity-70 transition hover:bg-white/10 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* COLLAPSED PANEL RE-OPEN PILLS (AUTO-SHOWN ON MOBILE/TABLET < 1024px) */}
      <button
        type="button"
        onClick={() => setLeftOpenOverride(true)}
        className={`fixed left-3 top-[4.25rem] z-20 items-center gap-1.5 rounded-xl border border-white/10 bg-[#070B14]/75 px-3 py-1.5 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-xl transition hover:border-white/25 ${
          leftOpenOverride === false
            ? "inline-flex"
            : leftOpenOverride === true
            ? "hidden"
            : "inline-flex lg:hidden"
        }`}
      >
        <PanelLeftOpen className="h-3.5 w-3.5 text-emerald-400" />
        <span>Boards</span>
      </button>

      <button
        type="button"
        onClick={() => setRightOpenOverride(true)}
        className={`fixed right-3 top-[4.25rem] z-20 items-center gap-1.5 rounded-xl border border-white/10 bg-[#070B14]/75 px-3 py-1.5 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-xl transition hover:border-white/25 ${
          rightOpenOverride === false
            ? "inline-flex"
            : rightOpenOverride === true
            ? "hidden"
            : "inline-flex lg:hidden"
        }`}
      >
        <PanelRightOpen className="h-3.5 w-3.5 text-emerald-400" />
        <span>
          Inspector{analysis ? ` (${analysis.components.length})` : ""}
        </span>
      </button>

      {/* LEFT SIDEBAR: w-72 (288px), COLLAPSED BY DEFAULT ON < 1024px */}
      <AnimatePresence>
        {isLeftVisible && (
          <motion.aside
            initial={{ x: -310, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -310, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className={`fixed bottom-3 left-3 top-[4.25rem] z-20 w-72 flex-col gap-3 overflow-y-auto rounded-2xl border border-white/10 bg-[#070B14]/80 p-4 shadow-2xl backdrop-blur-xl ${
              leftOpenOverride === true ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Triage Input
              </span>
              <button
                type="button"
                onClick={() => setLeftOpenOverride(false)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Collapse left panel"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            {/* Minimal Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileUpload(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
              className={`group cursor-pointer rounded-xl border border-dashed p-3.5 text-center transition ${
                isDraggingOver
                  ? "border-emerald-400 bg-emerald-500/15"
                  : "border-white/15 bg-white/[0.03] hover:border-emerald-400/50 hover:bg-white/[0.06]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                  e.target.value = "";
                }}
              />
              <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 transition group-hover:scale-105">
                {isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="h-4 w-4" />
                )}
              </div>
              <p className="text-xs font-medium text-slate-200">
                Drop PCB image or browse
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                3D triage via gemini-3.8-flash
              </p>
            </div>

            {/* Minimal Sample Board Cards */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-400">
                  Sample Boards
                </span>
                <button
                  type="button"
                  onClick={() => setPreferLiveOnSamples((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                    preferLiveOnSamples
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>{preferLiveOnSamples ? "Live AI" : "Instant"}</span>
                </button>
              </div>

              <div className="space-y-2">
                {SAMPLE_BOARDS.map((preset) => {
                  const isActive = activeSampleId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => handleSelectSample(preset)}
                      className={`group flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                        isActive
                          ? "border-emerald-400/60 bg-emerald-500/10"
                          : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preset.imagePath}
                        alt={preset.title}
                        className="h-10 w-14 shrink-0 rounded-lg border border-white/10 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-slate-100">
                          {preset.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400">
                          <span>{preset.badge}</span>
                          <span className="font-mono text-emerald-300">
                            ~{preset.estimatedGrams}g
                          </span>
                        </div>
                        <p
                          className={`mt-1 text-[10px] leading-snug text-slate-400 ${
                            isActive
                              ? "block"
                              : "hidden group-hover:block"
                          }`}
                        >
                          {preset.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single Compact Bottom Stat Bar */}
            <div className="mt-auto flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                <Leaf className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-slate-300">
                  Session Impact:{" "}
                  <strong className="font-mono text-emerald-300">
                    {impactStats.totalGramsDiverted}g saved
                  </strong>
                </span>
              </div>
              {impactStats.boardsTriaged > 0 && (
                <button
                  type="button"
                  onClick={handleResetImpact}
                  title={`Hazards isolated: ${impactStats.hazardsIsolated} · Parts saved: ${impactStats.reusablePartsSaved}. Click to reset.`}
                  className="text-[10px] text-slate-500 transition hover:text-slate-300"
                >
                  Reset
                </button>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* RIGHT INSPECTOR DRAWER: w-80 (320px), CONDENSED HEADER & COMBINED FILTER/TAB ROW */}
      <AnimatePresence>
        {isRightVisible && (
          <motion.aside
            initial={{ x: 340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 340, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className={`fixed bottom-3 right-3 top-[4.25rem] z-20 w-80 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#070B14]/75 shadow-2xl backdrop-blur-xl ${
              rightOpenOverride === true ? "flex" : "hidden lg:flex"
            }`}
          >
            {/* Compact Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
              <div className="min-w-0">
                <h2 className="truncate text-xs font-semibold text-slate-100">
                  {activeBoardTitle}
                </h2>
                <p className="text-[10px] text-slate-400">
                  {analysis
                    ? `${analysis.components.length} parts · ${analysis.estimatedDivertedGrams}g diverted`
                    : "3D PCB Hardware Twin"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRightOpenOverride(false)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Collapse inspector drawer"
              >
                <PanelRightClose className="h-4 w-4" />
              </button>
            </div>

            {errorBanner && (
              <div className="mx-3 mt-2.5 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/15 p-2.5 text-[11px] text-red-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                <span>{errorBanner}</span>
              </div>
            )}
            {noticeBanner && (
              <div className="mx-3 mt-2.5 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-2 text-[10px] text-amber-200">
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                <span>{noticeBanner}</span>
              </div>
            )}

            {isAnalyzing ? (
              <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
                <div className="flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-200">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                  <span>Mapping salvage coordinates...</span>
                </div>
                {[0, 1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className="animate-pulse space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-3 w-36 rounded bg-white/10" />
                      <div className="h-3 w-12 rounded-full bg-white/10" />
                    </div>
                    <div className="h-2.5 w-full rounded bg-white/5" />
                    <div className="h-2.5 w-4/5 rounded bg-white/5" />
                  </div>
                ))}
              </div>
            ) : !analysis ? (
              /* Hero Standby Guide + Maps Locator */
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center gap-1 border-b border-white/10 px-3 py-2 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setHeroTab("guide")}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      heroTab === "guide"
                        ? "bg-white/15 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroTab("locator")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                      heroTab === "locator"
                        ? "bg-white/15 text-cyan-200"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    <span>Drop-Offs</span>
                  </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
                  {heroTab === "guide" ? (
                    <>
                      <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                          <Zap className="h-3.5 w-3.5" />
                          <span>Interactive 3D Stage</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                          Select a sample board or drop a PCB photo to project
                          3D bounding pedestals and salvage instructions.
                        </p>
                      </div>

                      <div className="space-y-2">
                        {(
                          [
                            "reusable",
                            "hazardous",
                            "recyclable_metal",
                          ] as const
                        ).map((cat) => {
                          const meta = CATEGORY_META[cat];
                          return (
                            <div
                              key={cat}
                              className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: meta.hex }}
                                />
                                <span className="text-xs font-medium text-slate-200">
                                  {meta.label}
                                </span>
                              </div>
                              <p className="mt-1 text-[10px] leading-snug text-slate-400">
                                {meta.description}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <PlacesLocatorPanel ref={locatorRef} apiKey={userApiKey} />
                  )}
                </div>
              </div>
            ) : (
              /* Analyzed Board Inspector: Condensed summary + 1 combined filter/tab row */
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="border-b border-white/10 px-3.5 py-2.5">
                  <p className="line-clamp-2 text-[11px] leading-snug text-slate-300">
                    {analysis.deviceSummary}
                  </p>
                  {hazardousComponents.length > 0 && (
                    <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-2 py-1 text-[10px] text-red-200">
                      <ShieldAlert className="h-3 w-3 shrink-0 text-red-400" />
                      <span className="truncate">
                        {hazardousComponents.length} hazard
                        {hazardousComponents.length > 1 ? "s" : ""}:{" "}
                        {hazardousComponents[0].name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Combined Category Filters + View Tabs in ONE Clean Row */}
                <div className="flex items-center justify-between gap-1 border-b border-white/10 px-2.5 py-1.5 text-[10px] font-medium">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setInspectorTab("components");
                        setCategoryFilter("all");
                      }}
                      className={`rounded-md px-1.5 py-1 transition ${
                        inspectorTab === "components" &&
                        categoryFilter === "all"
                          ? "bg-white/15 text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      All
                    </button>
                    {(
                      ["reusable", "hazardous", "recyclable_metal"] as const
                    ).map((cat) => {
                      const meta = CATEGORY_META[cat];
                      const active =
                        inspectorTab === "components" && categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          title={meta.label}
                          onClick={() => {
                            setInspectorTab("components");
                            setCategoryFilter(cat);
                          }}
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition ${
                            active
                              ? "bg-white/15 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: meta.hex }}
                          />
                          <span>{categoryCounts[cat]}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-0.5 border-l border-white/10 pl-1.5">
                    <button
                      type="button"
                      onClick={() => setInspectorTab("diy")}
                      className={`rounded-md px-1.5 py-1 transition ${
                        inspectorTab === "diy"
                          ? "bg-white/15 text-amber-300"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      DIY
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectorTab("teardown")}
                      className={`rounded-md px-1.5 py-1 transition ${
                        inspectorTab === "teardown"
                          ? "bg-white/15 text-cyan-300"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      Steps
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectorTab("locator")}
                      className={`rounded-md px-1.5 py-1 transition ${
                        inspectorTab === "locator"
                          ? "bg-white/15 text-cyan-300"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      Maps
                    </button>
                  </div>
                </div>

                {/* Inspector Content Immediately Above the Fold */}
                <div className="flex-1 overflow-y-auto p-3">
                  {inspectorTab === "components" && (
                    <div className="space-y-2">
                      {filteredEntries.map(({ component, index }) => {
                        const meta =
                          CATEGORY_META[component.category] ??
                          CATEGORY_META.reusable;
                        const isSelected = selectedIndex === index;
                        const isHovered = hoveredIndex === index;
                        const savedItem = findSavedBinItem(component);

                        return (
                          <div
                            key={`${component.name}-${index}`}
                            ref={(el) => {
                              cardRefs.current[index] = el;
                            }}
                            role="button"
                            tabIndex={0}
                            onClick={() =>
                              handleSelectComponent(isSelected ? null : index)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handleSelectComponent(
                                  isSelected ? null : index
                                );
                              }
                            }}
                            onMouseEnter={() => setHoveredIndex(index)}
                            onMouseLeave={() => setHoveredIndex(null)}
                            className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition ${
                              isSelected
                                ? `${meta.borderClass} bg-white/[0.08] ring-1 ${meta.ringClass}`
                                : isHovered
                                ? "border-white/25 bg-white/[0.06]"
                                : "border-white/10 bg-white/[0.03] hover:border-white/20"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded font-mono text-[9px] font-bold text-slate-950"
                                  style={{ backgroundColor: meta.hex }}
                                >
                                  {index + 1}
                                </span>
                                <span className="text-xs font-medium text-slate-100">
                                  {component.name}
                                </span>
                              </div>
                              <span
                                className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${meta.borderClass} ${meta.bgClass} ${meta.textClass}`}
                              >
                                {meta.shortLabel}
                              </span>
                            </div>

                            <p className="mt-1.5 text-[11px] leading-snug text-slate-300">
                              {component.reusePotential}
                            </p>

                            <p className="mt-1 text-[10px] leading-snug text-slate-400">
                              {component.conditionNote}
                            </p>

                            {component.category === "hazardous" && (
                              <div className="mt-1.5 flex items-start gap-1 rounded-lg bg-red-500/10 px-2 py-1 text-[10px] leading-snug text-red-200">
                                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-red-400" />
                                <span>{component.safetyWarning}</span>
                              </div>
                            )}

                            <div className="mt-2 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSaveToBin(component);
                                }}
                                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                                  savedItem
                                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                                    : "border-white/10 bg-white/5 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-200"
                                }`}
                              >
                                {savedItem ? (
                                  <>
                                    <BookmarkCheck className="h-3 w-3 text-emerald-400" />
                                    <span>In Bin</span>
                                  </>
                                ) : (
                                  <>
                                    <BookmarkPlus className="h-3 w-3 text-emerald-400" />
                                    <span>Save to Bin</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const binItem = handleSaveToBin(component);
                                  setQrModalItem(binItem);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-cyan-200 transition hover:border-cyan-400/50"
                              >
                                <QrCode className="h-3 w-3 text-cyan-400" />
                                <span>QR</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {inspectorTab === "diy" && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
                        <Hammer className="h-3.5 w-3.5" />
                        <span>Salvage Build Ideas</span>
                      </div>
                      {analysis.diyProjectIdeas.map((idea, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-[11px] leading-relaxed text-slate-200"
                        >
                          {idea}
                        </div>
                      ))}
                    </div>
                  )}

                  {inspectorTab === "teardown" && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                        <Wrench className="h-3.5 w-3.5" />
                        <span>Safe Teardown Steps</span>
                      </div>
                      {analysis.safeTeardownSteps.map((step, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-[11px] leading-relaxed text-slate-200"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {inspectorTab === "locator" && (
                    <PlacesLocatorPanel
                      ref={locatorRef}
                      apiKey={userApiKey}
                      boardSummary={analysis.deviceSummary}
                    />
                  )}
                </div>
              </div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* BOTTOM 3D LEGEND BAR CENTERED CLEANLY BETWEEN SIDEBARS */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-10 flex justify-center px-3 lg:left-[18.75rem] lg:right-[20.75rem]">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/10 bg-[#070B14]/70 px-3.5 py-1 text-[10px] text-slate-300 backdrop-blur-xl">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            Reusable
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
            Hazardous
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
            Metal/Copper
          </span>
          {viewMode === "3d" && selectedIndex !== null && (
            <>
              <span className="text-slate-600">·</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedIndex(null);
                  setCameraResetNonce((n) => n + 1);
                }}
                className="font-medium text-emerald-300 hover:text-emerald-200"
              >
                Reset Focus
              </button>
            </>
          )}
        </div>
      </div>

      {/* MODALS & DRAWERS */}
      <ApiKeyModal
        key={`${apiKeyModalOpen}-${userApiKey}`}
        isOpen={apiKeyModalOpen}
        onClose={() => setApiKeyModalOpen(false)}
        apiKey={userApiKey}
        serverKeyConfigured={serverKeyConfigured}
        onSaveKey={handleSaveApiKey}
      />

      <SalvageBinDrawer
        isOpen={binDrawerOpen}
        onClose={() => setBinDrawerOpen(false)}
        items={salvageBinItems}
        onRemoveItem={handleRemoveFromBin}
        onClearBin={handleClearBin}
        onExportBinCsv={handleExportBinCsv}
        onOpenQr={(item) => setQrModalItem(item)}
      />

      <QrStickerModal
        item={qrModalItem}
        onClose={() => setQrModalItem(null)}
      />

      <DemoTourOverlay
        key={demoTourRunId}
        isActive={demoTourActive}
        onStop={() => {
          setDemoAutoRotate(false);
          setDemoTourActive(false);
        }}
        callbacks={tourCallbacks}
      />
    </div>
  );
}
