"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Flashlight,
  ImagePlus,
  Keyboard,
  Loader2,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import {
  LOYALTY_WALLET_PROGRAMS,
  compressCardPhotoToDataUrl,
  decodeBarcodeFromImageFile,
  detectLoyaltyProgramFromCode,
  formatCardNumberForDisplay,
  getNativeBarcodeDetector,
  getWalletProgramMeta,
  normalizeBarcodeFormat,
  renderCardBarcodeSvg,
  sanitizeCardNumber,
  type LoyaltyProgramSlug,
  type SupportedBarcodeFormat,
} from "@/lib/loyalty-scanner";
import { cn } from "@/lib/format";

type EntryTab = "camera" | "photo" | "manual";

export function LoyaltyCardScannerModal() {
  const {
    isScannerModalOpen,
    scannerInitialProgramSlug,
    closeScannerModal,
    addWalletCard,
    openTillCard,
  } = useShopper();

  const [activeTab, setActiveTab] = useState<EntryTab>("camera");
  const [programSlug, setProgramSlug] =
    useState<LoyaltyProgramSlug>("smart-shopper");
  const [userOverrodeProgram, setUserOverrodeProgram] =
    useState<boolean>(false);
  const [cardNumberInput, setCardNumberInput] = useState<string>("");
  const [cardLabelInput, setCardLabelInput] = useState<string>("");
  const [customRetailerInput, setCustomRetailerInput] = useState<string>("");
  const [barcodeFormat, setBarcodeFormat] =
    useState<SupportedBarcodeFormat>("CODE_128");
  const [cardPhotoDataUrl, setCardPhotoDataUrl] = useState<string | null>(null);
  const [enableForPricing, setEnableForPricing] = useState<boolean>(true);

  // Camera & Decoder state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const [cameraStarting, setCameraStarting] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);

  // Photo decode & submission state
  const [photoStatus, setPhotoStatus] = useState<{
    type: "decoding" | "success" | "fallback" | "error";
    message: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [autoDetectedBanner, setAutoDetectedBanner] = useState<string | null>(
    null
  );

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
    setCameraStarting(false);
  }, []);

  // Reset form when modal opens
  useEffect(() => {
    if (!isScannerModalOpen) {
      stopCamera();
      return;
    }
    const defaultSlug = scannerInitialProgramSlug ?? "smart-shopper";
    setProgramSlug(defaultSlug);
    setUserOverrodeProgram(Boolean(scannerInitialProgramSlug));
    setCardNumberInput("");
    setCardLabelInput("");
    setCustomRetailerInput("");
    setBarcodeFormat(getWalletProgramMeta(defaultSlug).preferredBarcodeFormat);
    setCardPhotoDataUrl(null);
    setEnableForPricing(true);
    setCameraError(null);
    setPhotoStatus(null);
    setFormError(null);
    setAutoDetectedBanner(null);

    const hasCameraApi =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia);
    setActiveTab(hasCameraApi ? "camera" : "manual");
  }, [isScannerModalOpen, scannerInitialProgramSlug, stopCamera]);

  const applyScannedValue = useCallback(
    (rawCode: string, rawFormat?: string | null) => {
      const detected = detectLoyaltyProgramFromCode(rawCode, rawFormat);
      setCardNumberInput(formatCardNumberForDisplay(detected.cleanedNumber));
      setBarcodeFormat(detected.barcodeFormat);
      setFormError(null);

      if (!userOverrodeProgram && detected.programSlug !== "custom") {
        setProgramSlug(detected.programSlug);
        const meta = getWalletProgramMeta(detected.programSlug);
        setAutoDetectedBanner(`Detected ${meta.defaultLabel}`);
      } else if (detected.confidence === "high") {
        const meta = getWalletProgramMeta(detected.programSlug);
        setAutoDetectedBanner(`Scanned ${meta.shortName} barcode`);
      } else {
        setAutoDetectedBanner("Barcode scanned — confirm card brand below");
      }

      stopCamera();
      setActiveTab("manual");
    },
    [stopCamera, userOverrodeProgram]
  );

  // Live Camera Lifecycle + Native BarcodeDetector / @zxing/browser Frame Loop
  useEffect(() => {
    if (!isScannerModalOpen || activeTab !== "camera") {
      stopCamera();
      return;
    }

    let cancelled = false;

    async function startLiveScanner() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError(
          "Live camera access isn't supported in this browser. Upload a card photo or enter your card number manually."
        );
        return;
      }

      setCameraStarting(true);
      setCameraError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          await videoEl.play().catch(() => undefined);
        }

        // Check flashlight / torch capability on the rear camera track
        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack && typeof videoTrack.getCapabilities === "function") {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
          };
          setTorchSupported(Boolean(caps?.torch));
        }

        setCameraStarting(false);

        const nativeDetector = getNativeBarcodeDetector();
        let zxingReader: {
          decodeFromCanvas: (
            canvas: HTMLCanvasElement
          ) => { getText: () => string; getBarcodeFormat: () => number };
          formatEnum: Record<number, string>;
        } | null = null;

        if (!nativeDetector) {
          const [
            { BrowserMultiFormatReader },
            { BarcodeFormat, DecodeHintType },
          ] = await Promise.all([
            import("@zxing/browser"),
            import("@zxing/library"),
          ]);
          const hints = new Map();
          hints.set(DecodeHintType.TRY_HARDER, true);
          hints.set(DecodeHintType.POSSIBLE_FORMATS, [
            BarcodeFormat.CODE_128,
            BarcodeFormat.EAN_13,
            BarcodeFormat.EAN_8,
            BarcodeFormat.UPC_A,
            BarcodeFormat.UPC_E,
            BarcodeFormat.QR_CODE,
            BarcodeFormat.PDF_417,
            BarcodeFormat.ITF,
          ]);
          const reader = new BrowserMultiFormatReader(hints);
          zxingReader = {
            decodeFromCanvas: (c: HTMLCanvasElement) =>
              reader.decodeFromCanvas(c),
            formatEnum: BarcodeFormat as unknown as Record<number, string>,
          };
        }

        const frameCanvas = document.createElement("canvas");
        let decodingFrame = false;

        scanTimerRef.current = window.setInterval(async () => {
          if (cancelled || decodingFrame) return;
          const v = videoRef.current;
          if (!v || v.readyState < 2 || v.videoWidth === 0) return;

          decodingFrame = true;
          try {
            if (nativeDetector) {
              const results = await nativeDetector.detect(v);
              const hit = results.find((r) => r.rawValue?.trim());
              if (hit) {
                applyScannedValue(hit.rawValue.trim(), hit.format);
                return;
              }
            } else if (zxingReader) {
              frameCanvas.width = v.videoWidth;
              frameCanvas.height = v.videoHeight;
              const ctx = frameCanvas.getContext("2d");
              if (ctx) {
                ctx.drawImage(v, 0, 0, frameCanvas.width, frameCanvas.height);
                try {
                  const res = zxingReader.decodeFromCanvas(frameCanvas);
                  const txt = res.getText()?.trim();
                  if (txt) {
                    const fmtName =
                      zxingReader.formatEnum[res.getBarcodeFormat()] ??
                      "CODE_128";
                    applyScannedValue(txt, fmtName);
                    return;
                  }
                } catch {
                  // No barcode in current frame — keep scanning
                }
              }
            }
          } catch {
            // Transient frame decode error
          } finally {
            decodingFrame = false;
          }
        }, 280);
      } catch (err) {
        setCameraStarting(false);
        const name = (err as { name?: string })?.name ?? "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "Camera permission was denied. Allow camera access in your browser bar, or upload a card photo / type the card number instead."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setCameraError(
            "No camera was detected on this device. Upload a screenshot/photo of your card or enter the number manually."
          );
        } else {
          setCameraError(
            "Could not start the camera stream. You can upload a photo of your card or enter the number manually."
          );
        }
      }
    }

    startLiveScanner();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isScannerModalOpen, activeTab, applyScannedValue, stopCamera]);

  const handleToggleTorch = async () => {
    const [track] = streamRef.current?.getVideoTracks() ?? [];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handlePhotoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoStatus({
      type: "decoding",
      message: "Scanning card photo for barcode or QR code…",
    });
    setFormError(null);

    try {
      const [decoded, compressedDataUrl] = await Promise.all([
        decodeBarcodeFromImageFile(file),
        compressCardPhotoToDataUrl(file).catch(() => null),
      ]);

      if (compressedDataUrl) {
        setCardPhotoDataUrl(compressedDataUrl);
      }

      if (decoded?.rawValue) {
        const detected = detectLoyaltyProgramFromCode(
          decoded.rawValue,
          decoded.format
        );
        setCardNumberInput(formatCardNumberForDisplay(detected.cleanedNumber));
        setBarcodeFormat(detected.barcodeFormat);

        if (!userOverrodeProgram && detected.programSlug !== "custom") {
          setProgramSlug(detected.programSlug);
        }

        const meta = getWalletProgramMeta(
          !userOverrodeProgram && detected.programSlug !== "custom"
            ? detected.programSlug
            : programSlug
        );

        setPhotoStatus({
          type: "success",
          message: `Decoded ${detected.barcodeFormat.replace("_", "-")} (${meta.shortName})! Review & save below.`,
        });
        setActiveTab("manual");
      } else {
        setPhotoStatus({
          type: "fallback",
          message:
            "Photo attached! The barcode looks faint or angled — type the digits printed under the barcode below to finish saving.",
        });
        setActiveTab("manual");
      }
    } catch {
      setPhotoStatus({
        type: "error",
        message:
          "Could not read that image file. Try a clearer photo or enter your card number manually.",
      });
    } finally {
      e.target.value = "";
    }
  };

  const handleCardNumberChange = (raw: string) => {
    setCardNumberInput(raw);
    setFormError(null);

    const cleaned = sanitizeCardNumber(raw);
    if (cleaned.length >= 6 && !userOverrodeProgram) {
      const detected = detectLoyaltyProgramFromCode(cleaned);
      if (detected.programSlug !== "custom") {
        setProgramSlug(detected.programSlug);
        setBarcodeFormat(
          normalizeBarcodeFormat(
            getWalletProgramMeta(detected.programSlug).preferredBarcodeFormat,
            cleaned
          )
        );
        setAutoDetectedBanner(
          `Auto-matched ${getWalletProgramMeta(detected.programSlug).defaultLabel}`
        );
      }
    }
  };

  const handleFillSampleCard = () => {
    const meta = getWalletProgramMeta(programSlug);
    setCardNumberInput(formatCardNumberForDisplay(meta.sampleDemoNumber));
    setBarcodeFormat(meta.preferredBarcodeFormat);
    setAutoDetectedBanner(`Loaded sample ${meta.shortName} number for testing`);
    setFormError(null);
    setActiveTab("manual");
  };

  const selectedProgramMeta = getWalletProgramMeta(programSlug);

  const livePreview = useMemo(() => {
    const clean = sanitizeCardNumber(cardNumberInput);
    if (clean.length < 3 || barcodeFormat === "MANUAL") return null;
    return renderCardBarcodeSvg(clean, barcodeFormat);
  }, [cardNumberInput, barcodeFormat]);

  const handleSaveCard = async (andOpenTill = false) => {
    const cleanNumber = sanitizeCardNumber(cardNumberInput);
    if (cleanNumber.length < 3) {
      setFormError("Please enter or scan a valid card number (at least 3 characters).");
      setActiveTab("manual");
      return;
    }

    const finalLabel =
      cardLabelInput.trim() || selectedProgramMeta.defaultLabel;
    const finalRetailer =
      programSlug === "custom"
        ? customRetailerInput.trim() || "Custom Store"
        : selectedProgramMeta.retailerNames;

    setSaving(true);
    setFormError(null);
    try {
      const saved = await addWalletCard({
        programSlug,
        cardLabel: finalLabel,
        retailerName: finalRetailer,
        cardNumber: cleanNumber,
        barcodeFormat,
        cardPhotoDataUrl,
        isActiveForPricing: enableForPricing,
      });
      closeScannerModal();
      if (andOpenTill) {
        openTillCard(saved);
      }
    } catch {
      setFormError("Could not save card right now. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!isScannerModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="scanner-modal-title"
              className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2"
            >
              <Tag className="w-5 h-5 text-emerald-600" />
              Add Loyalty / Rewards Card
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scan barcode, upload a card screenshot, or type your number
            </p>
          </div>

          <button
            type="button"
            onClick={closeScannerModal}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            aria-label="Close scanner modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveTab("camera")}
              className={cn(
                "py-2 px-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                activeTab === "camera"
                  ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              )}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Scan Card</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("photo")}
              className={cn(
                "py-2 px-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                activeTab === "photo"
                  ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              )}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("manual")}
              className={cn(
                "py-2 px-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                activeTab === "manual"
                  ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              )}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Type Number</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Status / Detection Banners */}
          {autoDetectedBanner && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{autoDetectedBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setAutoDetectedBanner(null)}
                className="text-[11px] underline opacity-75 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {photoStatus && (
            <div
              className={cn(
                "rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 border",
                photoStatus.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                  : photoStatus.type === "decoding"
                  ? "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200"
              )}
            >
              {photoStatus.type === "decoding" ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{photoStatus.message}</span>
            </div>
          )}

          {/* TAB 1: LIVE CAMERA SCANNER */}
          {activeTab === "camera" && (
            <div className="space-y-3">
              {cameraError ? (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-5 text-center space-y-3">
                  <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
                  <p className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-200">
                    {cameraError}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("photo")}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      Upload Card Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("manual")}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white cursor-pointer"
                    >
                      Enter Number Manually
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[16/10] border border-slate-800">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />

                  {/* Viewfinder Targeting Reticle */}
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                    <div className="w-full max-w-[270px] h-28 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.48)] relative flex items-center justify-center">
                      <div className="w-[90%] h-0.5 bg-emerald-400/90 animate-pulse rounded-full" />
                    </div>
                    <span className="mt-3 px-3 py-1 rounded-full bg-black/65 text-[11px] font-semibold text-white">
                      {cameraStarting
                        ? "Starting rear camera…"
                        : "Align plastic card barcode or digital QR inside frame"}
                    </span>
                  </div>

                  {/* Torch / Flashlight Toggle (when hardware supports it) */}
                  {torchSupported && (
                    <button
                      type="button"
                      onClick={handleToggleTorch}
                      className={cn(
                        "absolute top-3 right-3 p-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                        torchOn
                          ? "bg-amber-400 text-slate-950"
                          : "bg-black/60 text-white hover:bg-black/80"
                      )}
                      aria-label="Toggle camera flashlight"
                    >
                      <Flashlight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Supports Smart Shopper, Xtra Savings, WRewards, SPAR, Boxer & QR</span>
                <button
                  type="button"
                  onClick={handleFillSampleCard}
                  className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Try Sample Card
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: UPLOAD PHOTO / SCREENSHOT */}
          {activeTab === "photo" && (
            <div className="space-y-3">
              <label className="block rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 p-6 text-center cursor-pointer transition-colors bg-slate-50/70 dark:bg-slate-800/30">
                <ImagePlus className="w-9 h-9 text-emerald-600 mx-auto mb-2" />
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Choose Card Photo or App Screenshot
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                  We&apos;ll automatically read the barcode or QR code on your
                  device. If your plastic card is worn, we&apos;ll attach the
                  photo for till fallback.
                </p>
                <span className="mt-3 inline-block px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                  Select Image
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {/* PROGRAM SELECTOR (Always visible for 1-tap override) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rewards Program
              </label>
              <button
                type="button"
                onClick={handleFillSampleCard}
                className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Fill demo {selectedProgramMeta.shortName} #
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LOYALTY_WALLET_PROGRAMS.map((prog) => {
                const selected = programSlug === prog.slug;
                return (
                  <button
                    key={prog.slug}
                    type="button"
                    onClick={() => {
                      setProgramSlug(prog.slug);
                      setUserOverrodeProgram(true);
                      if (!cardNumberInput.trim()) {
                        setBarcodeFormat(prog.preferredBarcodeFormat);
                      }
                    }}
                    className={cn(
                      "p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer",
                      selected
                        ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-500"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    )}
                  >
                    <span
                      className="w-3 h-7 rounded-full shrink-0"
                      style={{ backgroundColor: prog.brandColor }}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {prog.shortName}
                      </span>
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {prog.retailerNames.split("&")[0]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CARD DETAILS & LIVE PREVIEW (Manual / Post-Scan Confirmation) */}
          {(activeTab === "manual" || cardNumberInput.trim().length > 0) && (
            <div className="space-y-3 pt-1">
              <div>
                <label
                  htmlFor="loyalty-card-number-input"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Card / Barcode Number <span className="text-rose-500">*</span>
                </label>
                <input
                  id="loyalty-card-number-input"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  value={cardNumberInput}
                  onChange={(e) => handleCardNumberChange(e.target.value)}
                  placeholder={selectedProgramMeta.placeholderNumber}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold text-sm tracking-wide text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="loyalty-card-label-input"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Card Nickname (Optional)
                  </label>
                  <input
                    id="loyalty-card-label-input"
                    type="text"
                    value={cardLabelInput}
                    onChange={(e) => setCardLabelInput(e.target.value)}
                    placeholder={selectedProgramMeta.defaultLabel}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="loyalty-barcode-format-select"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Till Scan Format
                  </label>
                  <select
                    id="loyalty-barcode-format-select"
                    value={barcodeFormat}
                    onChange={(e) =>
                      setBarcodeFormat(e.target.value as SupportedBarcodeFormat)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="CODE_128">1D Barcode (Code 128)</option>
                    <option value="EAN_13">1D Barcode (EAN-13)</option>
                    <option value="UPC_A">1D Barcode (UPC-A)</option>
                    <option value="QR_CODE">2D QR Code</option>
                    <option value="PDF_417">2D PDF417</option>
                    <option value="MANUAL">Number Only (Key-in)</option>
                  </select>
                </div>
              </div>

              {programSlug === "custom" && (
                <div>
                  <label
                    htmlFor="custom-retailer-name-input"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Store / Club Name
                  </label>
                  <input
                    id="custom-retailer-name-input"
                    type="text"
                    value={customRetailerInput}
                    onChange={(e) => setCustomRetailerInput(e.target.value)}
                    placeholder="e.g. Dis-Chem Benefit, Clicks ClubCard, Butcher Club"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              {/* Live Scannable Barcode Preview */}
              {livePreview?.svg && (
                <div className="rounded-2xl bg-white border border-slate-200 p-3 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Live Till Barcode Preview
                  </div>
                  <div
                    className={cn(
                      "mx-auto flex items-center justify-center [&_svg]:max-w-full [&_svg]:h-auto",
                      livePreview.renderedAs === "qr"
                        ? "w-28 h-28"
                        : "max-w-[260px]"
                    )}
                    dangerouslySetInnerHTML={{ __html: livePreview.svg }}
                  />
                </div>
              )}

              {/* Auto-Enable Loyalty Pricing Toggle */}
              {selectedProgramMeta.pricingProgramName && (
                <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 cursor-pointer">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Unlock {selectedProgramMeta.pricingProgramName} Specials
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Automatically include member discounts in price
                      comparisons &amp; trolley totals
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableForPricing}
                    onChange={(e) => setEnableForPricing(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                  />
                </label>
              )}
            </div>
          )}

          {formError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={closeScannerModal}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveCard(true)}
              className="px-3.5 py-2.5 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-extrabold transition-colors disabled:opacity-50 cursor-pointer"
            >
              Save &amp; Show at Till
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveCard(false)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving…" : "Save to Wallet"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
