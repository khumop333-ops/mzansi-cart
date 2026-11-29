"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Barcode,
  Check,
  Copy,
  Image as ImageIcon,
  QrCode,
  Sun,
  X,
} from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import {
  formatCardNumberForDisplay,
  getWalletProgramMeta,
  renderCardBarcodeSvg,
} from "@/lib/loyalty-scanner";
import { cn } from "@/lib/format";

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

export function TillBarcodeDisplayModal() {
  const { activeTillCard, closeTillCard } = useShopper();

  const [displayMode, setDisplayMode] = useState<"1d" | "qr" | "photo">("1d");
  const [copied, setCopied] = useState<boolean>(false);
  const [keepAwakeWanted, setKeepAwakeWanted] = useState<boolean>(true);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const [wakeLockSupported, setWakeLockSupported] = useState<boolean>(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!activeTillCard) return;
    setDisplayMode(
      activeTillCard.barcodeFormat === "QR_CODE" ? "qr" : "1d"
    );
    setCopied(false);
  }, [activeTillCard]);

  const releaseWakeLock = useCallback(async () => {
    if (sentinelRef.current) {
      try {
        await sentinelRef.current.release();
      } catch {
        // Ignore release errors
      }
      sentinelRef.current = null;
    }
    setWakeLockActive(false);
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      setWakeLockSupported(false);
      setWakeLockActive(false);
      return;
    }
    setWakeLockSupported(true);
    try {
      const wl = (
        navigator as Navigator & {
          wakeLock: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
        }
      ).wakeLock;
      const sentinel = await wl.request("screen");
      sentinelRef.current = sentinel;
      setWakeLockActive(true);
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  useEffect(() => {
    if (!activeTillCard || !keepAwakeWanted) {
      releaseWakeLock();
      return;
    }

    requestWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && keepAwakeWanted) {
        requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      releaseWakeLock();
    };
  }, [activeTillCard, keepAwakeWanted, requestWakeLock, releaseWakeLock]);

  const renderedBarcode = useMemo(() => {
    if (!activeTillCard || displayMode === "photo") {
      return { svg: "", renderedAs: "1d" as const };
    }
    return renderCardBarcodeSvg(
      activeTillCard.cardNumber,
      activeTillCard.barcodeFormat,
      displayMode
    );
  }, [activeTillCard, displayMode]);

  if (!activeTillCard) return null;

  const meta = getWalletProgramMeta(activeTillCard.programSlug);
  const formattedNumber = formatCardNumberForDisplay(activeTillCard.cardNumber);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(activeTillCard.cardNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="till-card-title"
    >
      <div className="w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-white/15 bg-slate-900 text-white flex flex-col">
        {/* Brand Header */}
        <div
          className="p-5 flex items-start justify-between gap-3 text-white"
          style={{ backgroundColor: meta.brandColor }}
        >
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/25 text-[11px] font-extrabold uppercase tracking-wider mb-1">
              <Sun className="w-3 h-3 text-amber-300" />
              Till Display Mode
            </div>
            <h2
              id="till-card-title"
              className="text-xl font-extrabold leading-tight truncate"
            >
              {activeTillCard.cardLabel}
            </h2>
            <p className="text-xs text-white/85 truncate mt-0.5">
              {activeTillCard.retailerName || meta.retailerNames}
            </p>
          </div>

          <button
            type="button"
            onClick={closeTillCard}
            className="p-2 rounded-full bg-black/25 hover:bg-black/40 text-white transition-colors cursor-pointer"
            aria-label="Close till display"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* High-Contrast White Scan Stage (Always bright white for optical scanners) */}
        <div className="p-5 bg-white text-slate-950 space-y-4">
          {/* Format Switcher (1D Barcode vs QR Code vs Photo) */}
          <div className="flex items-center justify-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setDisplayMode("1d")}
              className={cn(
                "flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                displayMode === "1d"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Barcode className="w-3.5 h-3.5" />
              1D Barcode
            </button>

            <button
              type="button"
              onClick={() => setDisplayMode("qr")}
              className={cn(
                "flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                displayMode === "qr"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <QrCode className="w-3.5 h-3.5" />
              QR Code
            </button>

            {activeTillCard.cardPhotoDataUrl && (
              <button
                type="button"
                onClick={() => setDisplayMode("photo")}
                className={cn(
                  "flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  displayMode === "photo"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Card Photo
              </button>
            )}
          </div>

          {/* Scannable Barcode / QR / Photo Area */}
          <div className="min-h-[176px] rounded-2xl border-2 border-slate-200 bg-white px-4 py-5 flex items-center justify-center">
            {displayMode === "photo" && activeTillCard.cardPhotoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeTillCard.cardPhotoDataUrl}
                alt={activeTillCard.cardLabel}
                className="max-h-48 rounded-xl object-contain"
              />
            ) : renderedBarcode.svg ? (
              <div
                className={cn(
                  "flex items-center justify-center [&_svg]:max-w-full [&_svg]:h-auto",
                  renderedBarcode.renderedAs === "qr"
                    ? "w-44 h-44"
                    : "w-full py-2"
                )}
                dangerouslySetInnerHTML={{ __html: renderedBarcode.svg }}
              />
            ) : (
              <p className="text-xs text-slate-500 font-medium">
                Manual card entry — read or copy card number below at the till.
              </p>
            )}
          </div>

          {/* Formatted Card Number + Copy Button */}
          <div className="rounded-2xl bg-slate-100 px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Card / Member Number
              </div>
              <div className="font-mono font-extrabold text-base sm:text-lg tracking-wider text-slate-950 break-all">
                {formattedNumber}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyNumber}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer",
                copied
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-900 hover:bg-slate-800 text-white"
              )}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Keep Screen Awake Footer */}
        <div className="px-5 py-3.5 bg-slate-950 flex items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={() => setKeepAwakeWanted((v) => !v)}
            className="inline-flex items-center gap-2 text-left cursor-pointer"
          >
            <span
              className={cn(
                "w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0",
                keepAwakeWanted && wakeLockActive
                  ? "bg-emerald-500 justify-end"
                  : keepAwakeWanted
                  ? "bg-amber-500 justify-end"
                  : "bg-slate-700 justify-start"
              )}
            >
              <span className="w-4 h-4 rounded-full bg-white" />
            </span>
            <span className="text-slate-300 font-semibold">
              Keep Screen Awake{" "}
              <span className="text-[11px] text-slate-400 font-normal">
                {wakeLockActive
                  ? "(Active)"
                  : wakeLockSupported
                  ? "(Paused)"
                  : "(Turn up screen brightness at till)"}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={closeTillCard}
            className="px-4 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
