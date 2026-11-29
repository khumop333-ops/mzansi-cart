import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Formats integer cents into South African Rand (ZAR) strings using en-ZA style:
 * e.g. 12999 -> "R 129.99", 4800 -> "R 48.00"
 */
export function formatZar(cents: number): string {
  const isNegative = cents < 0;
  const absRands = Math.abs(cents) / 100;
  const formatted = absRands.toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  // Normalize space vs comma decimal separator across Node ICU builds
  const normalized = formatted.replace(/,(\d{2})$/, ".$1");
  return `${isNegative ? "-R " : "R "}${normalized}`;
}

/**
 * Compact ZAR formatter when whole rands are exact (e.g. R 48 vs R 45.50)
 */
export function formatZarCompact(cents: number): string {
  if (cents % 100 === 0) {
    const rands = Math.round(cents / 100);
    return `R ${rands.toLocaleString("en-ZA")}`;
  }
  return formatZar(cents);
}

/**
 * Returns human-friendly special countdown label from validUntil date
 */
export function formatSpecialExpiry(
  validUntil: Date | string | null | undefined,
  now: Date = new Date()
): { label: string; urgent: boolean; expired: boolean } | null {
  if (!validUntil) return null;
  const target =
    typeof validUntil === "string" ? new Date(validUntil) : validUntil;
  if (Number.isNaN(target.getTime())) return null;

  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) {
    return { label: "Expired", urgent: false, expired: true };
  }

  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 1) {
    return { label: "Ends today", urgent: true, expired: false };
  }
  if (days === 2) {
    return { label: "Ends in 2 days", urgent: true, expired: false };
  }
  return {
    label: `Ends in ${days} days`,
    urgent: days <= 3,
    expired: false,
  };
}
