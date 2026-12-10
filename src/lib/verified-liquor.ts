import type { SaRegion } from "@/db/schema";
import { isOfferActive } from "@/lib/verified-offers";

export interface LiquorSpecial {
  id: string;
  retailer: "shoprite" | "pick-n-pay";
  retailerName: string;
  title: string;
  priceCents: number;
  priceLabel: string;
  matchKey?: string;
  terms: string;
  start: string;
  end: string;
  source: string;
}

// Dated retailer leaflets, manually matched by brand and pack; not live stock.
const shoprite = "https://specials.shoprite.co.za/deals/rsaliquorshopfestivesavings23nov13dec26/index.html";
const pnp = "https://pnpcatalogues.hflip.co/22408cedee.html";
const shopriteTerms = "Xtra Savings card required. Selected Gauteng Shoprite LiquorShops; excludes wholesale. Stock and store participation vary.";
const pnpTerms = "Smart Shopper price at participating Gauteng Pick n Pay liquor outlets; check branch, stock and eligible variants.";
const shopriteRows: Array<[string, string, number, string?]> = [
  ["tanqueray", "Tanqueray London Dry Gin 750ml", 26999, "tanqueray-london-dry-750"],
  ["wild-africa", "Wild Africa Original cream liqueur 750ml", 12999, "wild-africa-original-750"],
  ["three-ships", "Three Ships Select Whisky 750ml", 17999],
  ["jameson", "Jameson Triple Distilled Irish Whiskey 750ml", 34999],
  ["jameson-reserve", "Jameson Select Reserve Irish Whiskey 750ml", 47999],
  ["chivas", "Chivas Regal 12-Year-Old Blended Scotch Whisky 750ml", 34999],
  ["black-label", "Johnnie Walker Black Label Blended Scotch Whisky 750ml", 37999],
  ["glenfiddich", "Glenfiddich 12-Year-Old Single Malt Scotch Whisky 750ml", 58999],
  ["jagermeister", "Jägermeister Original or Orange liqueur 750ml", 31999],
  ["olmeca", "Olmeca Silver or Reposado tequila 750ml", 24999],
  ["hendricks", "Hendrick's Handcrafted Gin 750ml", 44999],
  ["smirnoff", "Smirnoff 1818 or Infusions vodka 750ml", 15999],
  ["captain-morgan", "Captain Morgan Original Spiced Gold spirit aperitif 750ml", 16999],
  ["robertson", "Robertson Winery wine assorted 1L", 4499],
  ["savanna", "Savanna Premium Dry or Angry Lemon cider 6 × 500ml non-returnable bottles", 28500],
  ["flying-fish", "Flying Fish Pressed Lemon flavoured beer cans 6 × 500ml", 18000],
];
const pnpRows: Array<[string, string, number, string?]> = [
  ["tanqueray", "Tanqueray London Dry Gin 750ml", 26999, "tanqueray-london-dry-750"],
  ["wild-africa", "Wild Africa Original cream liqueur 750ml", 12999, "wild-africa-original-750"],
  ["gentleman-jack", "Jack Daniel's Gentleman Jack Tennessee Whiskey 750ml", 38999],
];
export const verifiedLiquorSpecials: LiquorSpecial[] = [
  ...shopriteRows.map(([id, title, cents, matchKey]) => ({
    id: `liquor-shoprite-${id}`, retailer: "shoprite" as const, retailerName: "Shoprite LiquorShop", title,
    priceCents: cents, priceLabel: id === "savanna" || id === "flying-fish" ? `Any 2 packs for R${cents / 100}` : `R${(cents / 100).toFixed(2)}`,
    terms: shopriteTerms, start: "2026-11-23", end: "2026-12-13", source: shoprite, matchKey,
  })),
  ...pnpRows.map(([id, title, cents, matchKey]) => ({
    id: `liquor-pnp-${id}`, retailer: "pick-n-pay" as const, retailerName: "Pick n Pay Liquor", title,
    priceCents: cents, priceLabel: `R${(cents / 100).toFixed(2)}`,
    terms: pnpTerms, start: "2026-11-30", end: "2026-12-13", source: pnp, matchKey,
  })),
];

export function selectLiquorSpecials(region: SaRegion, stores: string[], now: Date, query = ""): LiquorSpecial[] {
  if (region !== "Gauteng") return [];
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return verifiedLiquorSpecials.filter((offer) => stores.includes(offer.retailer) && isOfferActive(offer, now) && tokens.every((t) => `${offer.title} ${offer.retailerName}`.toLowerCase().includes(t)));
}

export function groupLiquorComparisons(offers: LiquorSpecial[]): LiquorSpecial[][] {
  const groups = new Map<string, LiquorSpecial[]>();
  for (const offer of offers) if (offer.matchKey) groups.set(offer.matchKey, [...(groups.get(offer.matchKey) ?? []), offer]);
  return [...groups.values()].filter((group) => new Set(group.map((item) => item.retailer)).size >= 2);
}
