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
  aisle?: string;
  prices: ComparisonPrice[];
}

export const verifiedComparisons: VerifiedComparison[] = [{
  id: "country-fresh-ice-cream-1-8l",
  title: "Country Fresh ice cream 1.8L",
  quantity: 2,
  aisle: "Frozen & dairy",
  notes: "Compare two tubs. Select an eligible matching flavour at both participating stores; flavours and stock may differ.",
  prices: [
    { retailer: "spar", retailerName: "SPAR", totalCents: 12000, advertised: "Any 2 for R120", terms: "SPAR shows a Rewards icon; confirm Rewards eligibility and Gauteng branch participation.", start: "2026-12-07", end: "2026-12-27", source: "https://www.spar.co.za/" },
    { retailer: "pick-n-pay", retailerName: "Pick n Pay", totalCents: 12598, advertised: "R62.99 each × 2", terms: "Smart Shopper price; participating Gauteng supermarkets and mini markets, excluding Hypermarkets.", start: "2026-11-30", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/22408cedee.html" },
  ],
}, {
  id: "stork-country-1kg", title: "Stork Country 40% fat spread 1kg", quantity: 1, aisle: "Frozen & dairy",
  notes: "Same 1kg tub. Confirm participating branch and card eligibility.", prices: [
    { retailer: "spar", retailerName: "SPAR", totalCents: 4699, advertised: "R46.99 each", terms: "SPAR shows a Rewards icon; confirm Rewards eligibility and Gauteng branch participation.", start: "2026-12-07", end: "2026-12-27", source: "https://www.spar.co.za/" },
    { retailer: "pick-n-pay", retailerName: "Pick n Pay", totalCents: 4799, advertised: "R47.99 each", terms: "Smart Shopper price; participating Gauteng supermarkets and mini markets, excluding Hypermarkets.", start: "2026-11-30", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/22408cedee.html" },
  ],
}, {
  id: "ricoffy-original-tin-750g", title: "Nescafé Ricoffy original 750g tin", quantity: 1, aisle: "Pantry & drinks",
  notes: "Same 750g tin, excluding decaf and refills. Shoprite online price may differ in-store and by delivery address.", prices: [
    { retailer: "shoprite", retailerName: "Shoprite", totalCents: 12999, advertised: "R129.99 each online", terms: "Online listing; check your address, local stock and any conditions.", start: "2026-12-08", end: "2026-12-27", source: "https://www.shoprite.co.za/product/nescafe-ricoffy-soluble-chicory-and-coffee-granules-750g-10127950EA" },
    { retailer: "pick-n-pay", retailerName: "Pick n Pay", totalCents: 13999, advertised: "R139.99 each", terms: "Smart Shopper price; participating Gauteng supermarkets and mini markets, excluding Hypermarkets.", start: "2026-11-30", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/22408cedee.html" },
  ],
}];

// Single-store products remain useful to browse but are never labelled as a comparison.
// Prices and terms are transcribed from the dated Pick n Pay Gauteng leaflet.
const pnpSingles: Array<[string, string, string, number]> = [
  ["butter", "PnP salted butter 500g brick", "Frozen & dairy", 6999],
  ["clover-bliss", "Clover Bliss double cream yoghurt 1kg assorted", "Frozen & dairy", 4499],
  ["rainbow-viennas", "Rainbow Simply Chicken viennas assorted 1kg", "Meat & fish", 11499],
  ["pnp-polony", "PnP no name chicken polony 2kg", "Meat & fish", 5499],
  ["ij-fish-fingers", "I&J Original fish fingers 600g", "Meat & fish", 7999],
  ["cereal", "Kellogg's Corn Flakes 750g", "Pantry & drinks", 4999],
  ["sunfoil", "Sunfoil sunflower oil 5L", "Pantry & drinks", 16499],
  ["snowflake", "Snowflake cake wheat flour 2.5kg", "Pantry & drinks", 3499],
  ["cremora", "Cremora coffee and tea creamer 750g", "Pantry & drinks", 4999],
  ["flour", "Snowflake self raising wheat flour 1kg", "Pantry & drinks", 1999],
  ["garbie", "Garbie Super Saver refuse bag roll 20s", "Household", 3499],
  ["catmor", "Catmor dry cat food assorted 1.5–2.1kg", "Household", 7499],
];
export const verifiedProducts: VerifiedComparison[] = [...verifiedComparisons, ...pnpSingles.map(([id, title, aisle, cents]) => ({
  id: `pnp-single-${id}`, title, aisle, quantity: 1,
  notes: "One verified store price; no cross-store match is currently listed.",
  prices: [{ retailer: "pick-n-pay", retailerName: "Pick n Pay", totalCents: cents, advertised: `R${(cents / 100).toFixed(2)} each`,
    terms: "Smart Shopper price; participating Gauteng supermarkets and mini markets, excluding Hypermarkets. Subject to stock and leaflet terms.",
    start: "2026-11-30", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/22408cedee.html" }],
}))];

export function selectProducts(region: SaRegion, stores: string[], now: Date, query = ""): VerifiedComparison[] {
  if (region !== "Gauteng") return [];
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return verifiedProducts.map(product => ({ ...product, prices: product.prices.filter(price => stores.includes(price.retailer) && isOfferActive(price, now)) }))
    .filter(product => product.prices.length > 0 && tokens.every(token => `${product.title} ${product.aisle ?? ""} ${product.prices.map(p => p.retailerName).join(" ")}`.toLowerCase().includes(token)));
}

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
