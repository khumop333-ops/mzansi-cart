import type { SaRegion } from "@/db/schema";
import { isOfferActive } from "@/lib/verified-offers";

/** Explicitly matched, dated observations. Totals cover the same number of packs. */
export interface ComparisonPrice {
  retailer: string;
  retailerName: string;
  totalCents: number;
  advertised: string;
  terms: string;
  start: string;
  end: string;
  source: string;
}
export interface VerifiedComparison {
  id: string;
  title: string;
  quantity: number;
  notes: string;
  prices: ComparisonPrice[];
}

export const verifiedComparisons: VerifiedComparison[] = [{
  id: "country-fresh-ice-cream-1-8l",
  title: "Country Fresh ice cream 1.8L",
  quantity: 2,
  notes: "Compare two tubs. Select an eligible matching flavour at both participating stores; flavours and stock may differ.",
  prices: [
    { retailer: "spar", retailerName: "SPAR", totalCents: 12000, advertised: "Any 2 for R120", terms: "SPAR shows a Rewards icon; confirm Rewards eligibility and Gauteng branch participation.", start: "2026-12-07", end: "2026-12-27", source: "https://www.spar.co.za/" },
    { retailer: "pick-n-pay", retailerName: "Pick n Pay", totalCents: 12598, advertised: "R62.99 each × 2", terms: "Smart Shopper price; participating Gauteng supermarkets and mini markets, excluding Hypermarkets.", start: "2026-11-30", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/22408cedee.html" },
  ],
}];

export function selectComparisons(region: SaRegion, stores: string[], now: Date, query: string): VerifiedComparison[] {
  if (region !== "Gauteng") return [];
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return verifiedComparisons.map((comparison) => ({
    ...comparison,
    prices: comparison.prices.filter((price) => stores.includes(price.retailer) && isOfferActive(price, now)),
  })).filter((comparison) => comparison.prices.length >= 2 && tokens.every((token) =>
    `${comparison.title} ${comparison.prices.map((p) => p.retailerName).join(" ")}`.toLowerCase().includes(token)
  ));
}
