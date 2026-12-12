"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeCanvas } from "qrcode.react";
import { Check, Copy, Download, QrCode, X } from "lucide-react";
import { CATEGORY_META } from "@/lib/salvageTheme";
import type { SalvageBinItem } from "@/types/salvage";

interface QrStickerModalProps {
  item: SalvageBinItem | null;
  onClose: () => void;
}

export default function QrStickerModal({ item, onClose }: QrStickerModalProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const stickerPayload = useMemo(() => {
    if (!item) return "";
    return JSON.stringify({
      app: "ReCircuit-3D",
      id: item.binId,
      part: item.name,
      category: item.category,
      board: item.sourceBoard,
      reuse: item.reusePotential,
      safety: item.safetyWarning,
      savedAt: item.savedAt,
    });
  }, [item]);

  const handleDownloadPng = () => {
    if (!item || !qrContainerRef.current) return;
    const canvas = qrContainerRef.current.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    const slug = item.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.href = url;
    link.download = `recircuit-qr-${slug || "part"}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyJson = async () => {
    if (!stickerPayload) return;
    try {
      await navigator.clipboard.writeText(stickerPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-700/70 bg-[#0b1220]/95 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-100">
                    Salvage Bin QR Sticker
                  </h2>
                  <p className="text-xs text-slate-400">
                    Print or attach to anti-static component bags
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
                aria-label="Close QR sticker modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Printable Sticker Card */}
            <div className="mt-5 rounded-2xl border border-slate-700 bg-white p-4 text-slate-900 shadow-inner">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-mono text-[11px] font-bold tracking-wider text-slate-800">
                  RECIRCUIT 3D // SALVAGE TAG
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-white"
                  style={{
                    backgroundColor:
                      CATEGORY_META[item.category]?.hex ?? "#10B981",
                  }}
                >
                  {CATEGORY_META[item.category]?.shortLabel ?? item.category}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-4">
                <div
                  ref={qrContainerRef}
                  className="shrink-0 rounded-xl border border-slate-200 bg-white p-2"
                >
                  <QRCodeCanvas
                    value={stickerPayload}
                    size={132}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#070B14"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-sm font-bold leading-snug text-slate-950">
                    {item.name}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">
                    SRC: {item.sourceBoard}
                  </div>
                  <p className="line-clamp-2 text-[11px] leading-snug text-slate-700">
                    {item.reusePotential}
                  </p>
                  <p className="line-clamp-2 rounded bg-red-50 px-1.5 py-1 text-[10px] font-medium text-red-700">
                    ⚠ {item.safetyWarning}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied JSON</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Payload</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download QR PNG</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
