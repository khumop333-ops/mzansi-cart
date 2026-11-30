"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Barcode,
  Check,
  Copy,
  Image as ImageIcon,
  QrCode,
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
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!activeTillCard) return;
    setDisplayMode(activeTillCard.barcodeFormat === "QR_CODE" ? "qr" : "1d");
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
      setWakeLockActive(false);
      return;
    }
    try {
      const wl = (
        navigator as Navigator & {
          wakeLock: {
            request: (type: "screen") => Promise<WakeLockSentinelLike>;
          };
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
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="till-card-title"
      onClick={closeTillCard}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header with 8px Brand Dot */}
        <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: meta.brandColor }}
              />
              <h2
                id="till-card-title"
                className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 truncate"
              >
                {activeTillCard.cardLabel}
              </h2>
            </div>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate pl-4">
              {activeTillCard.retailerName || meta.retailerNames}
            </p>
          </div>

          <button
            type="button"
            onClick={closeTillCard}
            className="w-8 h-8 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 inline-flex items-center justify-center cursor-pointer"
            aria-label="Close till display"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        {/* High-Contrast Pure White Optical Scan Stage */}
        <div className="p-4 bg-white text-zinc-950 space-y-3.5">
          {/* Format Switcher */}
          <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setDisplayMode("1d")}
              className={cn(
                "flex-1 py-1.5 px-2 rounded-md text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                displayMode === "1d"
                  ? "bg-white text-zinc-900"
                  : "text-zinc-500 hover:text-zinc-900"
              )}
            >
              <Barcode className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Barcode</span>
            </button>

            <button
              type="button"
              onClick={() => setDisplayMode("qr")}
              className={cn(
                "flex-1 py-1.5 px-2 rounded-md text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                displayMode === "qr"
                  ? "bg-white text-zinc-900"
                  : "text-zinc-500 hover:text-zinc-900"
              )}
            >
              <QrCode className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>QR Code</span>
            </button>

            {activeTillCard.cardPhotoDataUrl && (
              <button
                type="button"
                onClick={() => setDisplayMode("photo")}
                className={cn(
                  "flex-1 py-1.5 px-2 rounded-md text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                  displayMode === "photo"
                    ? "bg-white text-zinc-900"
                    : "text-zinc-500 hover:text-zinc-900"
                )}
              >
                <ImageIcon className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Photo</span>
              </button>
            )}
          </div>

          {/* Scannable Barcode / QR Stage */}
          <div className="min-h-[168px] rounded-xl border border-zinc-200 bg-white px-4 py-5 flex items-center justify-center">
            {displayMode === "photo" && activeTillCard.cardPhotoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeTillCard.cardPhotoDataUrl}
                alt={activeTillCard.cardLabel}
                className="max-h-44 rounded-lg object-contain"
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
              <p className="text-[12px] text-zinc-500">
                Read or copy card number below at the till.
              </p>
            )}
          </div>

          {/* Card Number + Copy */}
          <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="font-mono font-semibold text-[15px] tabular-nums tracking-wider text-zinc-900 break-all">
              {formattedNumber}
            </span>

            <button
              type="button"
              onClick={handleCopyNumber}
              className="h-8 px-2.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-900 text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[1.75] text-[#15803D]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Keep Screen Awake Toggle */}
        <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 text-[12px]">
          <button
            type="button"
            onClick={() => setKeepAwakeWanted((v) => !v)}
            className="inline-flex items-center gap-2 text-zinc-600 dark:text-zinc-400 cursor-pointer"
          >
            <span
              className={cn(
                "w-7 h-4 rounded-full p-0.5 transition-colors flex items-center shrink-0",
                keepAwakeWanted && wakeLockActive
                  ? "bg-[#15803D] justify-end"
                  : keepAwakeWanted
                  ? "bg-zinc-900 dark:bg-zinc-200 justify-end"
                  : "bg-zinc-300 dark:bg-zinc-700 justify-start"
              )}
            >
              <span className="w-3 h-3 rounded-full bg-white dark:bg-zinc-900" />
            </span>
            <span>Keep screen awake</span>
          </button>

          <button
            type="button"
            onClick={closeTillCard}
            className="font-medium text-zinc-900 dark:text-zinc-100 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
