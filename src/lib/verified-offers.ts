import type { SaRegion } from "@/db/schema";

// Manually checked against the linked sources. These are editorial highlights,
// not storePrices: the database cannot represent regional or conditional bundles.
export interface VerifiedOffer {
  id: string;
  retailer: string;
  retailerName: string;
  regions: SaRegion[];
  title: string;
  price: string;
  terms: string;
  start: string;
  end: string;
  source: string;
}

export const verifiedOffers: VerifiedOffer[] = [
  {
    id: "pnp-breakfast-2026", retailer: "pick-n-pay", retailerName: "Pick n Pay",
    regions: ["Gauteng"],
    title: "Blue Ribbon white sliced bread 700g + PnP large eggs 6 pack + Clover fresh full-cream milk 2L assorted",
    price: "All 3 for R49.99",
    terms: "Smart Shopper online offer. Add all three eligible items; check your delivery address, stock and retailer terms.",
    start: "2026-10-07", end: "2027-01-24",
    source: "https://www.pnp.co.za/pnp-large-eggs-6-pack/p/000000000000118676_EA",
  },
  {
    id: "spar-ice-cream-2026", retailer: "spar", retailerName: "SPAR",
    regions: ["Gauteng"], title: "Country Fresh ice cream 1.8L assorted",
    price: "Any 2 for R120", terms: "Check branch participation, stock and whether SPAR Rewards is required.",
    start: "2026-12-07", end: "2026-12-27",
    source: "https://www.spar.co.za/Specials-2026/Gauteng/SPAR-Fairlands-Gauteng",
  },
  {
    id: "spar-custard-2026", retailer: "spar", retailerName: "SPAR",
    regions: ["Gauteng"], title: "Ultra Mel custard 1kg",
    price: "Any 2 for R48", terms: "Check branch participation, stock and whether SPAR Rewards is required.",
    start: "2026-12-07", end: "2026-12-27",
    source: "https://www.spar.co.za/Specials-2026/Gauteng",
  },
  {
    id: "boxer-coffee-gp-2026", retailer: "boxer", retailerName: "Boxer", regions: ["Gauteng"],
    title: "Cremora creamer 750g + Nescafé Ricoffy 250g or refill pouch 280g",
    price: "Both for R99", terms: "Listed in the Gauteng flyer by a third-party catalogue; check participating branches, stock and terms.",
    start: "2026-11-30", end: "2026-12-13", source: "https://my-catalogue.co.za/products/creamer?store=boxer",
  },
  {
    id: "boxer-polony-gp-2026", retailer: "boxer", retailerName: "Boxer", regions: ["Gauteng"],
    title: "Best Cook French or chicken polony 1kg + Parmalat processed cheese slices 200g assorted",
    price: "Both for R60", terms: "Listed in the Gauteng flyer by a third-party catalogue; check participating branches, stock and terms.",
    start: "2026-11-30", end: "2026-12-13", source: "https://my-catalogue.co.za/products/parmalat?store=boxer",
  },
  {
    id: "woolworths-easy-wok-gp-2026", retailer: "woolworths", retailerName: "Woolworths", regions: ["Gauteng"],
    title: "Easy wok: Bright & Crunchy 375g + fresh egg noodles 250g + Thai coconut sauce 100g",
    price: "All 3 for R85", terms: "Sweet & sour sauce also available as an option. Check branch availability and retailer terms.",
    start: "2026-12-07", end: "2026-12-20", source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20GP.pdf",
  },
  {
    id: "woolworths-bulk-wok-gp-2026", retailer: "woolworths", retailerName: "Woolworths", regions: ["Gauteng"],
    title: "Bulk wok: julienne stir fry 700g + fresh egg noodles 500g + Thai coconut sauce 225g",
    price: "All 3 for R125", terms: "Sweet & sour or peanut Asian sauce also available as options. Check branch availability and retailer terms.",
    start: "2026-12-07", end: "2026-12-20", source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20GP.pdf",
  },
  {
    id: "shoprite-coke-online-2026", retailer: "shoprite", retailerName: "Shoprite", regions: ["Gauteng"],
    title: "Coca-Cola Original Taste Less Sugar 2L", price: "2 for R50",
    terms: "Online product listing; price, loyalty conditions and availability may vary by location. Check your store before buying.",
    start: "2026-12-08", end: "2026-12-27", source: "https://www.shoprite.co.za/product/coca-cola-original-taste-less-sugar-soft-drink-2l-10136669EA",
  },
  {
    id: "makro-chicken-2026", retailer: "makro", retailerName: "Makro", regions: ["Gauteng"],
    title: "New Era frozen chicken thighs or mixed portions 2 × 5kg", price: "2 × 5kg for R460",
    terms: "Third-party catalogue listing; check local participation, availability and terms before buying.",
    start: "2026-12-01", end: "2026-12-15", source: "https://www.cataloguespecials.co.za/stores/makro/specials/new-era-frozen-chicken-thighs-or-mixed-portions-offer-71864253/",
  },
  {
    id: "game-oats-2026", retailer: "game", retailerName: "Game", regions: ["Gauteng"],
    title: "Bokomo oats 1kg", price: "2 for R75",
    terms: "More 4 Less online offer; check local availability and terms. No loyalty card required according to Game.",
    start: "2026-12-08", end: "2027-01-31", source: "https://www.game.co.za/event/more4less",
  },
  {
    id: "woolworths-wok-2026", retailer: "woolworths", retailerName: "Woolworths",
    regions: ["Western Cape", "Eastern Cape"],
    title: "Easy wok: Bright & Crunchy 375g + fresh egg noodles 250g + Thai coconut sauce 100g",
    price: "All 3 for R85", terms: "Sweet & sour sauce also available as an option. Subject to availability; check retailer terms.",
    start: "2026-12-07", end: "2026-12-20",
    source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20WC.pdf",
  },
];

export interface VerifiedCatalogue {
  id: string;
  retailer: string;
  retailerName: string;
  regions: SaRegion[];
  title: string;
  start: string;
  end: string;
  source: string;
}

export const verifiedCatalogues: VerifiedCatalogue[] = [
  { id: "shoprite-gp", retailer: "shoprite", retailerName: "Shoprite", regions: ["Gauteng"], title: "Christmas savings • Gauteng", start: "2026-12-07", end: "2026-12-27", source: "https://specials.shoprite.co.za/deals/gnchristmassavings07dec27dec2026/index.html" },
  { id: "checkers-gp", retailer: "checkers", retailerName: "Checkers", regions: ["Gauteng"], title: "Mid-month promotion • Gauteng", start: "2026-12-07", end: "2026-12-26", source: "https://www.allcatalogues.co.za/catalogues/checkers/288751" },
  { id: "makro-gp", retailer: "makro", retailerName: "Makro", regions: ["Gauteng"], title: "December specials • check local participation", start: "2026-12-01", end: "2026-12-15", source: "https://specialstoday.co.za/makro-specials/makro-specials-from-tuesday-01-12-2026" },
  { id: "pnp-weekly-gp", retailer: "pick-n-pay", retailerName: "Pick n Pay", regions: ["Gauteng"], title: "Weekly specials • Gauteng", start: "2026-12-07", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/90775aebd7.html" },
  { id: "pnp-festive-gp", retailer: "pick-n-pay", retailerName: "Pick n Pay", regions: ["Gauteng"], title: "Festive specials • Gauteng", start: "2026-11-30", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/22408cedee.html" },
  { id: "boxer-gp", retailer: "boxer", retailerName: "Boxer", regions: ["Gauteng"], title: "More this Christmas • Gauteng", start: "2026-11-30", end: "2026-12-13", source: "https://www.guzzle.co.za/specials/catalogue/106147/boxer-superstores" },
  { id: "spar-gp", retailer: "spar", retailerName: "SPAR", regions: ["Gauteng"], title: "My Christmas, My SPAR • Inland", start: "2026-12-07", end: "2026-12-27", source: "https://www.guzzle.co.za/specials/catalogue/106013/spar" },
  { id: "woolworths-gp", retailer: "woolworths", retailerName: "Woolworths", regions: ["Gauteng"], title: "Daily Difference • Gauteng", start: "2026-12-07", end: "2026-12-20", source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20GP.pdf" },
  { id: "woolworths-cape", retailer: "woolworths", retailerName: "Woolworths", regions: ["Western Cape", "Eastern Cape"], title: "Daily Difference • Western & Eastern Cape", start: "2026-12-07", end: "2026-12-20", source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20WC.pdf" },
  { id: "game-gp", retailer: "game", retailerName: "Game", regions: ["Gauteng"], title: "More 4 Less • check local participation", start: "2026-11-01", end: "2027-01-31", source: "https://www.guzzle.co.za/specials/catalogue/105450/game" },
];

/** Date-only leaflet validity is inclusive in South Africa (UTC+2). */
export function isOfferActive(item: { start: string; end: string }, now: Date): boolean {
  const time = now.getTime();
  return time >= Date.parse(`${item.start}T00:00:00+02:00`) && time < Date.parse(`${item.end}T23:59:59.999+02:00`) + 1;
}

export function selectVerified<T extends { retailer: string; regions: SaRegion[]; start: string; end: string }>(items: T[], region: SaRegion, stores: string[], now: Date): T[] {
  return items.filter((item) => stores.includes(item.retailer) && item.regions.includes(region) && isOfferActive(item, now));
}
