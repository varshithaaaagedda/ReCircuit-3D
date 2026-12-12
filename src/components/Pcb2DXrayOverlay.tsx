"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ScanLine, Sparkles, Eye } from "lucide-react";
import type { SalvageComponent } from "@/types/salvage";
import { CATEGORY_META } from "@/lib/salvageTheme";

interface Pcb2DXrayOverlayProps {
  imageUrl: string | null;
  components: SalvageComponent[];
  selectedIndex: number | null;
  hoveredIndex: number | null;
  onSelectComponent: (index: number | null) => void;
  onHoverComponent: (index: number | null) => void;
  isAnalyzing: boolean;
}

export default function Pcb2DXrayOverlay({
  imageUrl,
  components,
  selectedIndex,
  hoveredIndex,
  onSelectComponent,
  onHoverComponent,
  isAnalyzing,
}: Pcb2DXrayOverlayProps) {
  const [xrayFilter, setXrayFilter] = useState(true);

  if (!imageUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#070B14] px-6">
        <div className="max-w-md rounded-2xl border border-emerald-500/25 bg-slate-950/80 p-8 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ScanLine className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-semibold text-slate-100">
            2D X-Ray Overlay Standby
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Upload a circuit board photo or launch one of the 3 sample e-waste
            boards on the left panel to project Gemini 3.8 Flash bounding boxes
            and X-Ray telemetry.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#070B14] p-6 pt-16 lg:pl-[19.5rem] lg:pr-[21.5rem]"
      onClick={() => onSelectComponent(null)}
    >
      {/* Subtle diagnostic grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div
        className="relative max-h-[76vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-950 shadow-[0_0_50px_rgba(16,185,129,0.12)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top X-Ray Viewport Bar */}
        <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/90 px-4 py-2 text-xs">
          <div className="flex items-center gap-2 font-mono text-emerald-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span>2D X-RAY DIAGNOSTIC OVERLAY</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">
              {components.length} ZONES MAPPED
            </span>
          </div>
          <button
            type="button"
            onClick={() => setXrayFilter((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition ${
              xrayFilter
                ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{xrayFilter ? "X-Ray Contrast On" : "Natural Color"}</span>
          </button>
        </div>

        {/* Image + Normalized Bounding Box Overlay */}
        <div className="relative aspect-[4/3] w-full bg-slate-950">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Analyzed PCB X-Ray Overlay"
            className="h-full w-full object-fill transition-all duration-300"
            style={{
              filter: xrayFilter
                ? "contrast(1.18) saturate(0.75) brightness(0.88) hue-rotate(-8deg)"
                : "none",
            }}
          />

          {/* Scan sweep while analyzing */}
          {isAnalyzing && (
            <motion.div
              className="pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_24px_#38bdf8]"
              animate={{ top: ["0%", "98%", "0%"] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
            />
          )}

          {/* Bounding boxes in 0..1000 normalized percentage space */}
          {components.map((comp, idx) => {
            const [ymin, xmin, ymax, xmax] = comp.box_2d;
            const meta =
              CATEGORY_META[comp.category] ?? CATEGORY_META.reusable;
            const isSelected = selectedIndex === idx;
            const isHovered = hoveredIndex === idx;

            const top = `${ymin / 10}%`;
            const left = `${xmin / 10}%`;
            const height = `${Math.max(2, (ymax - ymin) / 10)}%`;
            const width = `${Math.max(2, (xmax - xmin) / 10)}%`;

            return (
              <button
                key={`${comp.name}-${idx}`}
                type="button"
                onClick={() => onSelectComponent(idx)}
                onMouseEnter={() => onHoverComponent(idx)}
                onMouseLeave={() => onHoverComponent(null)}
                aria-label={`Inspect ${comp.name}`}
                className="group absolute cursor-pointer rounded transition-all duration-150 focus:outline-none"
                style={{
                  top,
                  left,
                  width,
                  height,
                  border: `2px solid ${isSelected ? "#ffffff" : meta.hex}`,
                  backgroundColor: isSelected
                    ? `${meta.hex}40`
                    : isHovered
                    ? `${meta.hex}30`
                    : `${meta.hex}18`,
                  boxShadow: isSelected
                    ? `0 0 22px ${meta.hex}99, inset 0 0 12px ${meta.hex}55`
                    : isHovered
                    ? `0 0 14px ${meta.hex}66`
                    : "none",
                  zIndex: isSelected ? 30 : isHovered ? 20 : 10,
                }}
              >
                {/* Index Pill */}
                <span
                  className="absolute -top-3 left-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-slate-950 shadow"
                  style={{
                    backgroundColor: isSelected ? "#ffffff" : meta.hex,
                  }}
                >
                  #{idx + 1}
                </span>

                {/* Floating Name Tag on Hover / Select */}
                {(isSelected || isHovered) && (
                  <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-slate-700 bg-slate-950/95 px-2 py-0.5 text-[11px] font-medium text-slate-100 shadow-xl">
                    <Sparkles
                      className="mr-1 inline h-3 w-3"
                      style={{ color: meta.hex }}
                    />
                    {comp.name}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
