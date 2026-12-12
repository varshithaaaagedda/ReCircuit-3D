"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Square, Volume2, VolumeX } from "lucide-react";

export interface DemoTourScene {
  id: number;
  startSec: number;
  endSec: number;
  label: string;
  caption: string;
}

export const DEMO_TOUR_DURATION_SEC = 75;

export const DEMO_TOUR_SCENES: DemoTourScene[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 10,
    label: "Hero 3D Twin",
    caption:
      "ReCircuit 3D: AI-Powered 3D X-Ray Triage for Broken Electronics.",
  },
  {
    id: 2,
    startSec: 10,
    endSec: 25,
    label: "3D Component Detection",
    caption:
      "Detect reusable chips (green), toxic hazards (red), and recoverable metals (amber).",
  },
  {
    id: 3,
    startSec: 25,
    endSec: 40,
    label: "Exploded View & X-Ray",
    caption:
      "Inspect crowded boards with Exploded 3D View and X-Ray trace mode.",
  },
  {
    id: 4,
    startSec: 40,
    endSec: 52,
    label: "Hazard & Teardown Guardrails",
    caption:
      "Flag high-voltage and chemical hazards before amateur teardown.",
  },
  {
    id: 5,
    startSec: 52,
    endSec: 64,
    label: "Salvage Bin & QR Tags",
    caption:
      "Tag salvaged components with QR labels and export CSV manifests.",
  },
  {
    id: 6,
    startSec: 64,
    endSec: 75,
    label: "Repair & Drop-Off Locator",
    caption: "Locate nearby repair shops and certified e-waste drop-offs.",
  },
];

export interface DemoTourTimelineCallbacks {
  onScene1Hero: () => void;
  onScene2RouterBoard: () => void;
  onScene2FocusPedestal: (index: number | null) => void;
  onScene3ResetAndPrepare: () => void;
  onScene3ExplodeHeight: (height: number) => void;
  onScene3XrayOn: () => void;
  onScene4HazardInspect: () => void;
  onScene4TeardownSteps: () => void;
  onScene5SaveAndOpenQr: () => void;
  onScene6LocatorAndImpact: () => void;
  onTourComplete: () => void;
}

interface DemoTourOverlayProps {
  isActive: boolean;
  onStop: () => void;
  callbacks: DemoTourTimelineCallbacks;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function getSceneAtTime(sec: number): DemoTourScene {
  return (
    DEMO_TOUR_SCENES.find((s) => sec >= s.startSec && sec < s.endSec) ??
    DEMO_TOUR_SCENES[DEMO_TOUR_SCENES.length - 1]
  );
}

export default function DemoTourOverlay({
  isActive,
  onStop,
  callbacks,
}: DemoTourOverlayProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceoverOn, setVoiceoverOn] = useState(true);

  const callbacksRef = useRef(callbacks);
  const voiceoverRef = useRef(voiceoverOn);
  const onStopRef = useRef(onStop);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    voiceoverRef.current = voiceoverOn;
  }, [voiceoverOn]);

  useEffect(() => {
    onStopRef.current = onStop;
  }, [onStop]);

  const speakCaption = (text: string) => {
    if (
      !voiceoverRef.current ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore browser speech synthesis blocks
    }
  };

  useEffect(() => {
    if (!isActive) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    const startMs = performance.now();
    const firedMilestones = new Set<string>();

    const triggerOnce = (key: string, fn: () => void) => {
      if (firedMilestones.has(key)) return;
      firedMilestones.add(key);
      fn();
    };

    // Scene 1 starts immediately at t = 0
    triggerOnce("scene1", () => {
      callbacksRef.current.onScene1Hero();
      speakCaption(DEMO_TOUR_SCENES[0].caption);
    });

    const intervalId = window.setInterval(() => {
      const elapsed = (performance.now() - startMs) / 1000;
      setElapsedSec(Math.min(DEMO_TOUR_DURATION_SEC, elapsed));

      // Scene 2 (10-25s): Select Damaged Wi-Fi Router Board & focus pedestals
      if (elapsed >= 10) {
        triggerOnce("scene2", () => {
          callbacksRef.current.onScene2RouterBoard();
          speakCaption(DEMO_TOUR_SCENES[1].caption);
        });
      }
      if (elapsed >= 14.5) {
        triggerOnce("scene2-reusable", () => {
          callbacksRef.current.onScene2FocusPedestal(1);
        });
      }
      if (elapsed >= 20) {
        triggerOnce("scene2-metal", () => {
          callbacksRef.current.onScene2FocusPedestal(3);
        });
      }

      // Scene 3 (25-40s): Animate Exploded View 0% -> 100% (0 -> 2.2) & X-Ray toggle
      if (elapsed >= 25) {
        triggerOnce("scene3", () => {
          callbacksRef.current.onScene3ResetAndPrepare();
          speakCaption(DEMO_TOUR_SCENES[2].caption);
        });
      }
      if (elapsed >= 25.5 && elapsed <= 34) {
        const progress = Math.min(1, (elapsed - 25.5) / 7.5);
        const eased = 1 - Math.pow(1 - progress, 2);
        callbacksRef.current.onScene3ExplodeHeight(
          Number((eased * 2.2).toFixed(2))
        );
      }
      if (elapsed >= 32) {
        triggerOnce("scene3-xray", () => {
          callbacksRef.current.onScene3XrayOn();
        });
      }

      // Scene 4 (40-52s): Highlight Vented Electrolytic Capacitor hazard & teardown steps
      if (elapsed >= 40) {
        triggerOnce("scene4", () => {
          callbacksRef.current.onScene4HazardInspect();
          speakCaption(DEMO_TOUR_SCENES[3].caption);
        });
      }
      if (elapsed >= 46.5) {
        triggerOnce("scene4-steps", () => {
          callbacksRef.current.onScene4TeardownSteps();
        });
      }

      // Scene 5 (52-64s): Save reusable component to Salvage Bin & open QR tag modal
      if (elapsed >= 52) {
        triggerOnce("scene5", () => {
          callbacksRef.current.onScene5SaveAndOpenQr();
          speakCaption(DEMO_TOUR_SCENES[4].caption);
        });
      }

      // Scene 6 (64-75s): Trigger Repair & Drop-Off Locator + Session Waste Impact
      if (elapsed >= 64) {
        triggerOnce("scene6", () => {
          callbacksRef.current.onScene6LocatorAndImpact();
          speakCaption(DEMO_TOUR_SCENES[5].caption);
        });
      }

      // Tour complete at 75s
      if (elapsed >= DEMO_TOUR_DURATION_SEC) {
        window.clearInterval(intervalId);
        callbacksRef.current.onTourComplete();
        onStopRef.current();
      }
    }, 50);

    return () => {
      window.clearInterval(intervalId);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isActive]);

  const handleToggleVoiceover = () => {
    const next = !voiceoverOn;
    setVoiceoverOn(next);
    if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    } else if (next && isActive) {
      const currentScene = getSceneAtTime(elapsedSec);
      voiceoverRef.current = true;
      speakCaption(currentScene.caption);
    }
  };

  const handleStopClick = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    callbacksRef.current.onTourComplete();
    onStop();
  };

  const activeScene = getSceneAtTime(elapsedSec);
  const progressPct = Math.min(
    100,
    (elapsedSec / DEMO_TOUR_DURATION_SEC) * 100
  );

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none fixed inset-x-0 bottom-[5.4rem] z-[60] flex justify-center px-3 lg:left-[18.75rem] lg:right-[20.75rem]"
        >
          <div className="pointer-events-auto w-full max-w-xl overflow-hidden rounded-2xl border border-emerald-500/40 bg-[#070B14]/90 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            {/* Top Progress Bar */}
            <div className="h-1 w-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Scene {activeScene.id}/6 · {activeScene.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {formatTime(elapsedSec)} / 1:15
                  </span>
                </div>

                <motion.p
                  key={activeScene.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-1.5 text-xs font-medium leading-snug text-slate-100 sm:text-sm"
                >
                  {activeScene.caption}
                </motion.p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleVoiceover}
                  title={
                    voiceoverOn
                      ? "Mute Web Speech narration"
                      : "Enable Web Speech narration"
                  }
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
                    voiceoverOn
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {voiceoverOn ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {voiceoverOn ? "Voice" : "Muted"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleStopClick}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-red-200 transition hover:bg-red-500/25"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>Stop Tour</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
