"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  Download,
  QrCode,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";
import { CATEGORY_META } from "@/lib/salvageTheme";
import type { SalvageBinItem } from "@/types/salvage";

interface SalvageBinDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: SalvageBinItem[];
  onRemoveItem: (binId: string) => void;
  onClearBin: () => void;
  onExportBinCsv: () => void;
  onOpenQr: (item: SalvageBinItem) => void;
}

export default function SalvageBinDrawer({
  isOpen,
  onClose,
  items,
  onRemoveItem,
  onClearBin,
  onExportBinCsv,
  onOpenQr,
}: SalvageBinDrawerProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 flex justify-end bg-slate-950/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: 360 }}
            animate={{ x: 0 }}
            exit={{ x: 360 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-slate-700/70 bg-[#0b1220]/95 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
                  <Archive className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    Salvage Bin Inventory ({items.length})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Persisted locally for bench harvest &amp; QR labeling
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
                aria-label="Close Salvage Bin drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Action bar */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 bg-slate-950/40 px-5 py-2.5">
              <button
                type="button"
                onClick={onExportBinCsv}
                disabled={items.length === 0}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  items.length > 0
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                    : "cursor-not-allowed border-slate-800 text-slate-500"
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Bin CSV</span>
              </button>

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={onClearBin}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-300 transition hover:bg-red-500/20"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear Bin</span>
                </button>
              )}
            </div>

            {/* Saved Items */}
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {items.length === 0 ? (
                <div className="mt-10 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center">
                  <Archive className="mx-auto mb-2.5 h-8 w-8 text-slate-600" />
                  <p className="text-xs font-semibold text-slate-300">
                    Your Salvage Bin is empty
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    Inspect any board and click{" "}
                    <span className="text-emerald-300">Save to Salvage Bin</span>{" "}
                    on reusable parts, metals, or hazards to track them and
                    generate QR bag stickers.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const meta =
                    CATEGORY_META[item.category] ?? CATEGORY_META.reusable;
                  return (
                    <div
                      key={item.binId}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.borderClass} ${meta.bgClass} ${meta.textClass}`}
                            >
                              {meta.shortLabel}
                            </span>
                            <span className="truncate font-mono text-[10px] text-slate-500">
                              {item.sourceBoard}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-xs font-semibold text-slate-100">
                            {item.name}
                          </h3>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenQr(item)}
                            title="Generate QR Sticker"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                          >
                            <QrCode className="h-3 w-3" />
                            <span>QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.binId)}
                            title="Remove from bin"
                            className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-800 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-1.5 text-[11px] leading-snug text-emerald-300/90">
                        {item.reusePotential}
                      </p>
                      <div className="mt-1.5 flex items-start gap-1 text-[10px] text-amber-200/85">
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                        <span>{item.safetyWarning}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
