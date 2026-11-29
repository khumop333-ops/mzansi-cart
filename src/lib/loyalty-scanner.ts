import bwipjs from "bwip-js";

// ---------------------------------------------------------------------------
// Types & South African Loyalty Program Definitions
// ---------------------------------------------------------------------------

export type LoyaltyProgramSlug =
  | "smart-shopper"
  | "xtra-savings"
  | "wrewards"
  | "spar-rewards"
  | "b-rewards"
  | "mcard"
  | "custom";

export type SupportedBarcodeFormat =
  | "CODE_128"
  | "EAN_13"
  | "UPC_A"
  | "QR_CODE"
  | "PDF_417"
  | "MANUAL";

export interface WalletLoyaltyCard {
  id: string;
  userId?: string | null;
  programSlug: LoyaltyProgramSlug;
  cardLabel: string;
  retailerName?: string | null;
  cardNumber: string;
  barcodeFormat: SupportedBarcodeFormat;
  cardPhotoDataUrl?: string | null;
  isActiveForPricing: boolean;
  createdAt: string;
}

export interface LoyaltyWalletProgramMeta {
  slug: LoyaltyProgramSlug;
  defaultLabel: string;
  shortName: string;
  retailerNames: string;
  pricingProgramName: string | null;
  brandColor: string;
  accentBg: string;
  preferredBarcodeFormat: SupportedBarcodeFormat;
  placeholderNumber: string;
  sampleDemoNumber: string;
}

export const LOYALTY_WALLET_PROGRAMS: readonly LoyaltyWalletProgramMeta[] = [
  {
    slug: "smart-shopper",
    defaultLabel: "Pick n Pay Smart Shopper",
    shortName: "Smart Shopper",
    retailerNames: "Pick n Pay & PnP Liquor",
    pricingProgramName: "Smart Shopper",
    brandColor: "#004B8D",
    accentBg: "from-[#004B8D] to-[#002E5D]",
    preferredBarcodeFormat: "CODE_128",
    placeholderNumber: "6007 8212 3456 4821",
    sampleDemoNumber: "6007821940284821",
  },
  {
    slug: "xtra-savings",
    defaultLabel: "Xtra Savings Card",
    shortName: "Xtra Savings",
    retailerNames: "Shoprite, Checkers & LiquorShop",
    pricingProgramName: "Xtra Savings",
    brandColor: "#E1251B",
    accentBg: "from-[#E1251B] to-[#00857A]",
    preferredBarcodeFormat: "EAN_13",
    placeholderNumber: "6009 8804 5120 3",
    sampleDemoNumber: "6009880451203",
  },
  {
    slug: "wrewards",
    defaultLabel: "Woolworths WRewards",
    shortName: "WRewards",
    retailerNames: "Woolworths Food & WCellar",
    pricingProgramName: "WRewards",
    brandColor: "#1F2937",
    accentBg: "from-slate-800 to-slate-950",
    preferredBarcodeFormat: "CODE_128",
    placeholderNumber: "6004 0091 8823 1104",
    sampleDemoNumber: "6004009188231104",
  },
  {
    slug: "spar-rewards",
    defaultLabel: "My SPAR Rewards",
    shortName: "SPAR Rewards",
    retailerNames: "SPAR & TOPS at SPAR",
    pricingProgramName: "SPAR Rewards",
    brandColor: "#007A3D",
    accentBg: "from-[#007A3D] to-[#004F27]",
    preferredBarcodeFormat: "CODE_128",
    placeholderNumber: "6009 6018 4429 0",
    sampleDemoNumber: "6009601844290",
  },
  {
    slug: "b-rewards",
    defaultLabel: "Boxer B-Rewards Club",
    shortName: "B-Rewards",
    retailerNames: "Boxer Superstores & Liquors",
    pricingProgramName: "B-Rewards",
    brandColor: "#D9232E",
    accentBg: "from-[#D9232E] to-[#9E141D]",
    preferredBarcodeFormat: "CODE_128",
    placeholderNumber: "6009 7055 2190 3318",
    sampleDemoNumber: "6009705521903318",
  },
  {
    slug: "mcard",
    defaultLabel: "Makro mCard",
    shortName: "mCard",
    retailerNames: "Makro Warehouse & Liquor",
    pricingProgramName: "mCard",
    brandColor: "#003399",
    accentBg: "from-[#003399] to-[#001F66]",
    preferredBarcodeFormat: "QR_CODE",
    placeholderNumber: "6009 5088 1004 7721",
    sampleDemoNumber: "MCARD-6009508810047721",
  },
  {
    slug: "custom",
    defaultLabel: "Custom Store Card",
    shortName: "Custom Card",
    retailerNames: "Any Store / Pharmacy / Club",
    pricingProgramName: null,
    brandColor: "#4F46E5",
    accentBg: "from-indigo-600 to-slate-900",
    preferredBarcodeFormat: "CODE_128",
    placeholderNumber: "Enter card or member number",
    sampleDemoNumber: "6001239900451288",
  },
] as const;

export function getWalletProgramMeta(
  slug: string | null | undefined
): LoyaltyWalletProgramMeta {
  const found = LOYALTY_WALLET_PROGRAMS.find((p) => p.slug === slug);
  return found ?? LOYALTY_WALLET_PROGRAMS[LOYALTY_WALLET_PROGRAMS.length - 1]!;
}

export function programSlugToPricingName(slug: string): string | null {
  return getWalletProgramMeta(slug).pricingProgramName;
}

export function pricingNameToProgramSlug(
  pricingProgramName: string
): LoyaltyProgramSlug | null {
  const normalized = pricingProgramName.trim().toLowerCase();
  const match = LOYALTY_WALLET_PROGRAMS.find(
    (p) => p.pricingProgramName?.toLowerCase() === normalized
  );
  return match?.slug ?? null;
}

// ---------------------------------------------------------------------------
// Card Number Sanitization, Formatting & Privacy Masking
// ---------------------------------------------------------------------------

/**
 * Strips whitespace & formatting dashes when purely numeric/alphanumeric, while
 * preserving structured QR payloads (e.g. URLs or colon-delimited tokens).
 */
export function sanitizeCardNumber(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Preserve URLs or structured QR payloads intact
  if (
    trimmed.includes("://") ||
    trimmed.startsWith("{") ||
    trimmed.includes("|")
  ) {
    return trimmed;
  }

  // Strip spaces and hyphens from typed/scanned card numbers
  return trimmed.replace(/[\s-]+/g, "");
}

/**
 * Formats a card number into readable groups for display and till key-in.
 */
export function formatCardNumberForDisplay(rawCardNumber: string): string {
  const clean = sanitizeCardNumber(rawCardNumber);
  if (!clean) return "";

  if (/^\d+$/.test(clean)) {
    // 10-digit SA mobile number style (082 555 4821)
    if (clean.length === 10 && clean.startsWith("0")) {
      return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6)}`;
    }
    // 13-digit EAN-13 style (6 009880 451209 or 4-4-4-1)
    if (clean.length === 13) {
      return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)} ${clean.slice(12)}`;
    }
    // Standard 12–20 digit card grouping in blocks of 4
    return clean.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  }

  if (clean.length > 28) {
    return `${clean.slice(0, 14)}…${clean.slice(-8)}`;
  }

  return clean;
}

/**
 * Masks all but the last 4 characters for wallet privacy (`•••• •••• •••• 4821`).
 */
export function maskCardNumber(rawCardNumber: string): string {
  const clean = sanitizeCardNumber(rawCardNumber);
  if (!clean) return "••••";
  if (clean.length <= 4) return clean;

  const visibleTail = clean.slice(-4);
  const hiddenCount = Math.min(12, Math.max(4, clean.length - 4));
  const groups = Math.ceil(hiddenCount / 4);
  const maskPrefix = Array.from({ length: groups }, () => "••••").join(" ");
  return `${maskPrefix} ${visibleTail}`;
}

// ---------------------------------------------------------------------------
// Barcode Format Normalization & SA Card Auto-Detection
// ---------------------------------------------------------------------------

export function normalizeBarcodeFormat(
  rawFormat?: string | null,
  cardValue?: string
): SupportedBarcodeFormat {
  const upper = (rawFormat ?? "").trim().toUpperCase().replace(/[-\s]/g, "_");

  if (upper.includes("QR")) return "QR_CODE";
  if (upper.includes("PDF") || upper.includes("417")) return "PDF_417";
  if (upper.includes("EAN_13") || upper === "EAN13") return "EAN_13";
  if (upper.includes("UPC_A") || upper === "UPCA") return "UPC_A";
  if (
    upper.includes("CODE_128") ||
    upper === "CODE128" ||
    upper.includes("CODE_39") ||
    upper.includes("ITF") ||
    upper.includes("EAN_8")
  ) {
    return "CODE_128";
  }
  if (upper === "MANUAL") return "MANUAL";

  // Infer sensible format from card value
  const clean = sanitizeCardNumber(cardValue ?? "");
  if (clean.includes("://") || clean.length > 32) {
    return "QR_CODE";
  }
  if (/^\d{13}$/.test(clean) && isValidEan13CheckDigit(clean)) {
    return "EAN_13";
  }
  if (/^\d{12}$/.test(clean) && isValidUpcACheckDigit(clean)) {
    return "UPC_A";
  }
  return "CODE_128";
}

export function isValidEan13CheckDigit(digits: string): boolean {
  if (!/^\d{13}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const d = Number(digits[i]);
    sum += i % 2 === 0 ? d : d * 3;
  }
  const expectedCheck = (10 - (sum % 10)) % 10;
  return expectedCheck === Number(digits[12]);
}

export function isValidUpcACheckDigit(digits: string): boolean {
  if (!/^\d{12}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const d = Number(digits[i]);
    sum += i % 2 === 0 ? d * 3 : d;
  }
  const expectedCheck = (10 - (sum % 10)) % 10;
  return expectedCheck === Number(digits[11]);
}

export interface DetectedCardResult {
  programSlug: LoyaltyProgramSlug;
  confidence: "high" | "medium" | "low";
  cleanedNumber: string;
  barcodeFormat: SupportedBarcodeFormat;
}

/**
 * Recognizes South African supermarket loyalty programs from barcode prefixes,
 * BIN ranges, or digital wallet QR payloads.
 */
export function detectLoyaltyProgramFromCode(
  rawCode: string,
  rawFormat?: string | null
): DetectedCardResult {
  const cleaned = sanitizeCardNumber(rawCode);
  const lower = cleaned.toLowerCase();
  const digitsOnly = cleaned.replace(/\D/g, "");
  const barcodeFormat = normalizeBarcodeFormat(rawFormat, cleaned);

  // 1. Explicit text / URL / QR markers
  if (
    lower.includes("smartshopper") ||
    lower.includes("pnp.co.za") ||
    lower.startsWith("pnp")
  ) {
    return {
      programSlug: "smart-shopper",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }
  if (
    lower.includes("xtrasavings") ||
    lower.includes("xtra") ||
    lower.includes("checkers") ||
    lower.includes("shoprite")
  ) {
    return {
      programSlug: "xtra-savings",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }
  if (lower.includes("wrewards") || lower.includes("woolworths")) {
    return {
      programSlug: "wrewards",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }
  if (lower.includes("spar")) {
    return {
      programSlug: "spar-rewards",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }
  if (lower.includes("brewards") || lower.includes("boxer")) {
    return {
      programSlug: "b-rewards",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }
  if (lower.includes("mcard") || lower.includes("makro")) {
    return {
      programSlug: "mcard",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }

  // 2. Numeric BIN / South African EAN-13 & 16-digit card prefix heuristics
  if (
    digitsOnly.startsWith("600782") ||
    digitsOnly.startsWith("6001007") ||
    digitsOnly.startsWith("9780")
  ) {
    return {
      programSlug: "smart-shopper",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }

  if (
    digitsOnly.startsWith("600988") ||
    digitsOnly.startsWith("6001008") ||
    digitsOnly.startsWith("9920") ||
    digitsOnly.startsWith("2900")
  ) {
    return {
      programSlug: "xtra-savings",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }

  if (
    digitsOnly.startsWith("600400") ||
    digitsOnly.startsWith("504507") ||
    digitsOnly.startsWith("600918")
  ) {
    return {
      programSlug: "wrewards",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }

  if (
    digitsOnly.startsWith("600960") ||
    (digitsOnly.length === 11 && digitsOnly.startsWith("27")) ||
    (digitsOnly.length === 10 && digitsOnly.startsWith("0"))
  ) {
    return {
      programSlug: "spar-rewards",
      confidence: digitsOnly.startsWith("600960") ? "high" : "medium",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }

  if (digitsOnly.startsWith("600970") || digitsOnly.startsWith("6270")) {
    return {
      programSlug: "b-rewards",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }

  if (digitsOnly.startsWith("600950") || digitsOnly.startsWith("8800")) {
    return {
      programSlug: "mcard",
      confidence: "high",
      cleanedNumber: cleaned,
      barcodeFormat,
    };
  }

  return {
    programSlug: "custom",
    confidence: "low",
    cleanedNumber: cleaned,
    barcodeFormat,
  };
}

// ---------------------------------------------------------------------------
// Till-Ready Vector SVG Barcode / QR Code Renderer
// ---------------------------------------------------------------------------

/**
 * Generates a high-contrast black-on-white SVG barcode or QR code string ready
 * for supermarket laser & 2D optical scanners at the till.
 */
export function renderCardBarcodeSvg(
  cardNumber: string,
  format: SupportedBarcodeFormat,
  overrideDisplayMode?: "1d" | "qr"
): { svg: string; renderedAs: "1d" | "qr" } {
  const clean = sanitizeCardNumber(cardNumber);
  if (!clean) {
    return { svg: "", renderedAs: "1d" };
  }

  const forceQr =
    overrideDisplayMode === "qr" ||
    (overrideDisplayMode !== "1d" && format === "QR_CODE");

  if (forceQr) {
    const svg = bwipjs.toSVG({
      bcid: "qrcode",
      text: clean,
      scale: 5,
      eclevel: "M",
      paddingwidth: 4,
      paddingheight: 4,
    });
    return { svg, renderedAs: "qr" };
  }

  if (format === "PDF_417" && overrideDisplayMode !== "1d") {
    const svg = bwipjs.toSVG({
      bcid: "pdf417",
      text: clean,
      scale: 3,
      height: 12,
      paddingwidth: 6,
      paddingheight: 4,
    });
    return { svg, renderedAs: "1d" };
  }

  if (
    format === "EAN_13" &&
    /^\d{13}$/.test(clean) &&
    isValidEan13CheckDigit(clean)
  ) {
    try {
      const svg = bwipjs.toSVG({
        bcid: "ean13",
        text: clean,
        scale: 3,
        height: 18,
        includetext: false,
        paddingwidth: 8,
        paddingheight: 4,
      });
      return { svg, renderedAs: "1d" };
    } catch {
      // Fall through to Code 128
    }
  }

  if (
    format === "UPC_A" &&
    /^\d{12}$/.test(clean) &&
    isValidUpcACheckDigit(clean)
  ) {
    try {
      const svg = bwipjs.toSVG({
        bcid: "upca",
        text: clean,
        scale: 3,
        height: 18,
        includetext: false,
        paddingwidth: 8,
        paddingheight: 4,
      });
      return { svg, renderedAs: "1d" };
    } catch {
      // Fall through to Code 128
    }
  }

  // Universal Code 128 fallback for any numeric/ASCII loyalty card
  try {
    const svg = bwipjs.toSVG({
      bcid: "code128",
      text: clean,
      scale: 3,
      height: 18,
      includetext: false,
      paddingwidth: 8,
      paddingheight: 4,
    });
    return { svg, renderedAs: "1d" };
  } catch {
    // Non-ASCII payload fallback -> QR code
    const svg = bwipjs.toSVG({
      bcid: "qrcode",
      text: clean,
      scale: 5,
      eclevel: "M",
      paddingwidth: 4,
      paddingheight: 4,
    });
    return { svg, renderedAs: "qr" };
  }
}

// ---------------------------------------------------------------------------
// Browser BarcodeDetector + ZXing Image & Camera Decoding Helpers
// ---------------------------------------------------------------------------

interface NativeDetectedBarcode {
  rawValue: string;
  format: string;
}

interface NativeBarcodeDetectorInstance {
  detect(source: ImageBitmapSource): Promise<NativeDetectedBarcode[]>;
}

interface NativeBarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): NativeBarcodeDetectorInstance;
  getSupportedFormats?: () => Promise<string[]>;
}

export function getNativeBarcodeDetector(): NativeBarcodeDetectorInstance | null {
  if (typeof window === "undefined") return null;
  const Ctor = (
    window as unknown as {
      BarcodeDetector?: NativeBarcodeDetectorConstructor;
    }
  ).BarcodeDetector;
  if (!Ctor) return null;

  try {
    return new Ctor({
      formats: [
        "code_128",
        "ean_13",
        "ean_8",
        "upc_a",
        "upc_e",
        "qr_code",
        "pdf417",
        "itf",
        "code_39",
      ],
    });
  } catch {
    try {
      return new Ctor();
    } catch {
      return null;
    }
  }
}

/**
 * Decodes a 1D barcode or 2D QR code from an uploaded image File/Blob using:
 * 1. Native Web `BarcodeDetector` API (when available)
 * 2. `@zxing/browser` (`BrowserMultiFormatReader`) with `TRY_HARDER`
 */
export async function decodeBarcodeFromImageFile(
  file: File
): Promise<{ rawValue: string; format: SupportedBarcodeFormat } | null> {
  if (typeof window === "undefined") return null;

  // 1. Try native BarcodeDetector first
  const nativeDetector = getNativeBarcodeDetector();
  if (nativeDetector && typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const hits = await nativeDetector.detect(bitmap);
      bitmap.close?.();
      const firstHit = hits.find((h) => h.rawValue?.trim());
      if (firstHit) {
        return {
          rawValue: firstHit.rawValue.trim(),
          format: normalizeBarcodeFormat(firstHit.format, firstHit.rawValue),
        };
      }
    } catch {
      // Fall through to ZXing
    }
  }

  // 2. Fallback to @zxing/browser multi-format decoder
  const objectUrl = URL.createObjectURL(file);
  try {
    const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] =
      await Promise.all([import("@zxing/browser"), import("@zxing/library")]);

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
      BarcodeFormat.CODE_39,
    ]);

    const reader = new BrowserMultiFormatReader(hints);
    const result = await reader.decodeFromImageUrl(objectUrl);
    const text = result.getText()?.trim();
    if (!text) return null;

    const zxingFmt = BarcodeFormat[result.getBarcodeFormat()] ?? "CODE_128";
    return {
      rawValue: text,
      format: normalizeBarcodeFormat(zxingFmt, text),
    };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Compresses an uploaded rewards card photo into a compact JPEG data URL
 * (<60KB) so shoppers can still attach worn/faint cards as a visual fallback.
 */
export async function compressCardPhotoToDataUrl(
  file: File,
  maxDimension = 720
): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(
        1,
        maxDimension / Math.max(img.width || 1, img.height || 1)
      );
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image file"));
    };
    img.src = url;
  });
}

// ---------------------------------------------------------------------------
// Wallet <-> Loyalty Pricing Engine Sync Helpers
// ---------------------------------------------------------------------------

/**
 * Computes the combined active loyalty program names used by MzansiCart's
 * pricing & trolley engine, merging manually enabled programs with active
 * saved wallet cards.
 */
export function mergeWalletCardsIntoActiveLoyaltyPrograms(
  walletCards: readonly Pick<
    WalletLoyaltyCard,
    "programSlug" | "isActiveForPricing"
  >[],
  manualLoyaltyPrograms: readonly string[]
): string[] {
  const activeSet = new Set(manualLoyaltyPrograms);

  // Track which programs have at least one saved card in the wallet:
  // for programs represented in the wallet, their `isActiveForPricing` state
  // drives whether that program is active!
  const programsInWallet = new Map<string, boolean>();

  for (const card of walletCards) {
    const pricingName = programSlugToPricingName(card.programSlug);
    if (!pricingName) continue;
    const prev = programsInWallet.get(pricingName) ?? false;
    programsInWallet.set(pricingName, prev || card.isActiveForPricing);
  }

  for (const [pricingName, anyCardActive] of programsInWallet.entries()) {
    if (anyCardActive) {
      activeSet.add(pricingName);
    } else {
      activeSet.delete(pricingName);
    }
  }

  return Array.from(activeSet);
}
