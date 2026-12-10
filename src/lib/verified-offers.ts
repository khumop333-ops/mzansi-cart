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
  priceCents: number;
  terms: string;
  start: string;
  end: string;
  source: string;
}

// Fixed-price multi-buys transcribed from the Daily Difference edition 293.
// Only the Gauteng leaflet is included.
const woolworthsCatalogueMultibuys = [
  { id: "vanilla-ice-cream", title: "Soft scoop vanilla ice cream 2L", price: "2 for R170", priceCents: 17000, terms: "Only soft scoop vanilla 2L is eligible." },
  { id: "flora-spread", title: "Flora plant spread 1kg", price: "Any 2 for R110", priceCents: 11000, terms: "Regular, light and Flora 50% plant spread are eligible." },
  { id: "custard", title: "Vanilla flavoured custard 1kg", price: "Any 2 for R50", priceCents: 5000, terms: "Includes lactose-free custard." },
  { id: "long-life-cream", title: "Long life cream 250ml", price: "Any 3 for R70", priceCents: 7000, terms: "Cream and whipping cream are eligible." },
  { id: "nestle-dessert", title: "Nestlé dessert treats", price: "Any 2 for R70", priceCents: 7000, terms: "Only Nestlé Caramel Treat, Gold Cross sweetened condensed milk and full cream sweetened condensed milk." },
  { id: "everyday-pasta", title: "Everyday pasta 500g", price: "Any 3 for R55", priceCents: 5500, terms: "Assorted eligible variants." },
  { id: "shredded-tuna", title: "Canned shredded tuna 170g", price: "Any 4 for R100", priceCents: 10000, terms: "Available in vegetable oil and brine." },
  { id: "baked-beans", title: "Baked beans in tomato sauce 410g", price: "Any 4 for R58", priceCents: 5800, terms: "Assorted eligible variants." },
  { id: "italian-tomatoes", title: "Selected Italian canned tomatoes 400g", price: "Any 2 for R40", priceCents: 4000, terms: "Diced and whole peeled only; excludes flavoured and organic variants." },
  { id: "coca-cola", title: "Coca-Cola Less Sugar 1.5L", price: "4 for R78", priceCents: 7800, terms: "Four eligible 1.5L bottles." },
  { id: "salad-bags", title: "Single leaf salad bags 80g–130g", price: "Any 2 for R30", priceCents: 3000, terms: "Assorted eligible variants." },
  { id: "juice-blends", title: "100% fruit and vegetable juice blends 1.5L", price: "Any 2 for R125", priceCents: 12500, terms: "Assorted eligible variants." },
  { id: "crunchy-stix", title: "Crunchy Stix or soya nibbles 150g", price: "Any 2 for R90", priceCents: 9000, terms: "Assorted eligible variants." },
  { id: "wlab-dishwash-bleach", title: "W.Lab dishwash liquid or thick bleach 750ml", price: "Any 2 for R50", priceCents: 5000, terms: "Lemon, lavender and regular bleach or lime dishwash liquid; excludes antibacterial variant." },
  { id: "wlab-cleaner", title: "W.Lab all-purpose cleaner 750ml", price: "Any 2 for R49.99", priceCents: 4999, terms: "Assorted eligible variants." },
] as const;

const woolworthsRegions: { suffix: string; regions: SaRegion[]; source: string }[] = [
  { suffix: "gp", regions: ["Gauteng"], source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20GP.pdf" },
];

const catalogueMultibuys: VerifiedOffer[] = woolworthsRegions.flatMap(({ suffix, regions, source }) =>
  woolworthsCatalogueMultibuys.map((deal) => ({
    ...deal, id: `woolworths-${deal.id}-${suffix}-2026`, retailer: "woolworths", retailerName: "Woolworths", regions, source,
    terms: `${deal.terms} Subject to availability; confirm branch and retailer terms.`,
    start: "2026-12-07", end: "2026-12-20",
  }))
);

// Fixed bundle totals from Pick n Pay's Gauteng supermarket/mini-market flyer.
const pnpCatalogueMultibuys: VerifiedOffer[] = [
  ["clover-yoghurt", "Clover low fat smooth yoghurt assorted 6 × 100g", 2, 3500],
  ["stirpie", "Parmalat Stirpie flavoured milk assorted 350ml", 2, 2800],
  ["yogisip", "Danone YogiSip drinking yoghurt assorted 250g", 2, 2000],
  ["tropika", "Clover Tropika dairy fruit mix assorted 2L", 2, 6500],
  ["bliss-six", "Clover Bliss double cream yoghurt assorted 6 × 100g", 2, 5000],
  ["bliss-tub", "Clover Bliss double cream yoghurt assorted 500g", 2, 5000],
  ["farmer-brown", "Farmer Brown Nourish crumbed chicken fillets or strips 360–400g", 2, 13000],
  ["cadbury", "Cadbury Dairy Milk or Bubbly slabs assorted 150g (excluding limited editions)", 2, 7500],
  ["twist", "PnP Twist soft drink assorted 2L", 2, 3300],
  ["sparletta", "Sparletta soft drink assorted 2L", 2, 3300],
  ["rhodes-juice", "Rhodes fruit juice blend assorted 6 × 200ml", 2, 8500],
  ["valpre", "Valpré still or sparkling spring water 1–1.5L", 2, 3200],
  ["pnp-water", "PnP natural still spring water 5L", 2, 4500],
  ["nescafe", "Nescafé cappuccino assorted 7–10 sachets", 2, 11000],
  ["maggi", "Maggi instant noodles assorted 5 × 68g", 2, 5300],
  ["soap", "Lifebuoy hygiene or Lux beauty soap 150–175g", 2, 2700],
  ["colgate", "Colgate Triple Action or Active Salt toothpaste 75–100ml", 2, 3400],
  ["purity", "Purity 2nd Food or pureed baby food assorted 110–125ml", 4, 5300],
  ["dettol", "Dettol hygiene soap assorted 175g", 2, 2800],
  ["omo", "Omo auto liquid detergent 2L or capsules 20s", 2, 21000],
  ["jik", "Jik bleach assorted 1.5L", 2, 6500],
  ["pine-gel", "Plush Supreme pine gel assorted 750ml–1L", 2, 7000],
  ["glade", "Glade Secrets aerosol assorted 180ml", 2, 8000],
  ["mr-min", "Mr Min multi-surface or wood polish assorted 300ml", 2, 8000],
  ["roller-towel", "PnP no name white roller towel 2-pack", 3, 6000],
] .map(([id, title, quantity, cents]) => ({
  id: `pnp-festive-${id}-2026`, retailer: "pick-n-pay", retailerName: "Pick n Pay", regions: ["Gauteng"],
  title, price: `Any ${quantity} for R${Number(cents) / 100}`, priceCents: cents,
  terms: "Smart Shopper price. Selected Gauteng supermarkets and mini markets; excludes Hypermarkets. Stock and product exclusions apply; check the leaflet.",
  start: "2026-11-30", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/22408cedee.html",
} as VerifiedOffer));

const pnpWeeklyCombos: VerifiedOffer[] = [
  ["veg-basket", "PnP all purpose potatoes 2kg + tomatoes 1kg + carrots 1kg + beetroot 1kg", "All 4 for R90", 9000, "Buy all four listed products."],
  ["salad", "PnP English cucumber + lettuce head + loose avocado + slicing tomatoes 2s", "All 4 for R60", 6000, "Buy all four listed products."],
  ["stir-fry", "Beef or chicken stir fry 350–400g + stir fry noodles 250g + sauce 100g + stir fry vegetables 400–420g", "All 4 for R120", 12000, "Buy all four eligible products."],
  ["hotdog", "PnP hotdog rolls 6s + Grabouw or Chakalaka chicken wors 500g", "Both for R65", 6500, "Buy both eligible products."],
  ["apples", "PnP Starking or Cripps Red apples 1.5kg", "Any 2 for R60", 6000, "Selected varieties."],
  ["milkshake", "First Choice milkshake assorted 275ml", "Any 2 for R30", 3000, "Smart Shopper price."],
  ["mini-dessert", "PnP mini desserts assorted 90g", "Any 3 for R99", 9900, "Smart Shopper price."],
  ["rana-pasta", "Rana filled pasta assorted 250g", "Any 2 for R150", 15000, "Smart Shopper price; excludes Rana gnocchi."],
  ["crumbed-burgers", "PnP crumbed chicken burgers or nuggets 400g", "2 for R69.99", 6999, "Selected varieties."],
  ["crumbed-strips", "PnP crumbed chicken strips 400g", "2 for R74.99", 7499, "Selected varieties."],
  ["crumbed-schnitzel", "PnP crumbed chicken schnitzel 600g", "2 for R109.99", 10999, "Selected varieties."],
].map(([id, title, price, priceCents, details]) => ({
  id: `pnp-weekly-${id}-2026`, retailer: "pick-n-pay", retailerName: "Pick n Pay", regions: ["Gauteng"],
  title, price, priceCents, terms: `${details} Participating Gauteng stores only; check stock and leaflet terms.`,
  start: "2026-12-07", end: "2026-12-13", source: "https://pnpcatalogues.hflip.co/90775aebd7.html",
} as VerifiedOffer));

// Game's More 4 Less page lists these selected products and complete multibuy prices.
const gameCatalogueMultibuys: VerifiedOffer[] = [
  ["jungle-oats", "Jungle oats pillow pack 2kg", 2, 15500],
  ["futurelife", "Futurelife Smart Food banana cereal 500g", 3, 14000],
  ["black-cat", "Black Cat smooth peanut butter 400g", 2, 7800],
  ["cornflakes", "Great Value corn flakes 1kg", 2, 8500],
  ["honey", "Little Bee honey 375g", 2, 12000],
  ["weetbix", "Bokomo Weet-Bix 1.35kg", 2, 15500],
  ["jam", "Hugo's smooth mixed fruit jam 900g", 2, 7000],
  ["beetroot", "Rhodes grated beetroot 780g", 2, 6000],
  ["soup", "Knorr Cup-A-Soup country vegetable 80g", 2, 3600],
  ["relish", "Miami braai relish 410g", 2, 3000],
  ["matcha", "Five Roses latte matcha 10 sachets 24g", 2, 13000],
  ["peaches", "Koo peach slices in syrup 410g", 2, 4500],
  ["aromat", "Knorr Aromat original refill trio 200g", 2, 5000],
  ["tennis-mini", "Bakers Mini Tennis biscuits 5 × 40g", 3, 11000],
  ["gingernuts-mini", "Bakers Mini Gingernuts biscuits 5 × 40g", 3, 11000],
  ["crinkle-chutney", "Willards Crinkle Cut fruit chutney chips 120g", 5, 7500],
  ["tennis-mint", "Bakers Tennis mint choc biscuits 200g", 4, 9500],
  ["eet-sum-mor", "Bakers Eet-Sum-Mor chocolate biscuits 200g", 2, 5700],
  ["grapetiser", "Grapetiser fruit juice 300ml", 6, 10000],
  ["powerade", "Powerade Mountain Blast 500ml", 6, 8000],
  ["roses", "Roses passion fruit cordial 750ml", 2, 8500],
  ["monster", "Monster Pipeline Punch energy drink 500ml", 3, 5600],
] .map(([id, title, quantity, cents]) => ({
  id: `game-more-${id}-2026`, retailer: "game", retailerName: "Game", regions: ["Gauteng"],
  title, price: `${quantity} for R${Number(cents) / 100}`, priceCents: cents,
  terms: "More 4 Less offer; check Gauteng branch or online stock and terms. Game says no loyalty card is required.",
  start: "2026-12-08", end: "2027-01-31", source: "https://www.game.co.za/event/more4less",
} as VerifiedOffer));

export const verifiedOffers: VerifiedOffer[] = [
  {
    id: "pnp-breakfast-2026", retailer: "pick-n-pay", retailerName: "Pick n Pay",
    regions: ["Gauteng"],
    title: "Blue Ribbon white sliced bread 700g + PnP large eggs 6 pack + Clover fresh full-cream milk 2L assorted",
    price: "All 3 for R49.99", priceCents: 4999,
    terms: "Smart Shopper online offer. Add all three eligible items; check your delivery address, stock and retailer terms.",
    start: "2026-10-07", end: "2027-01-24",
    source: "https://www.pnp.co.za/pnp-large-eggs-6-pack/p/000000000000118676_EA",
  },
  {
    id: "spar-ice-cream-2026", retailer: "spar", retailerName: "SPAR",
    regions: ["Gauteng"], title: "Country Fresh ice cream 1.8L assorted",
    price: "Any 2 for R120", priceCents: 12000, terms: "SPAR lists this under national and regional specials with a Rewards icon. Check SPAR Rewards, Gauteng branch participation and stock.",
    start: "2026-12-07", end: "2026-12-27",
    source: "https://www.spar.co.za/",
  },
  {
    id: "spar-custard-2026", retailer: "spar", retailerName: "SPAR",
    regions: ["Gauteng"], title: "Ultra Mel custard 1kg",
    price: "Any 2 for R48", priceCents: 4800, terms: "SPAR lists this under national and regional specials with a Rewards icon. Check SPAR Rewards, Gauteng branch participation and stock.",
    start: "2026-12-07", end: "2026-12-27",
    source: "https://www.spar.co.za/",
  },
  {
    id: "woolworths-easy-wok-gp-2026", retailer: "woolworths", retailerName: "Woolworths", regions: ["Gauteng"],
    title: "Easy wok: Bright & Crunchy 375g + fresh egg noodles 250g + Thai coconut sauce 100g",
    price: "All 3 for R85", priceCents: 8500, terms: "Sweet & sour sauce also available as an option. Check branch availability and retailer terms.",
    start: "2026-12-07", end: "2026-12-20", source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20GP.pdf",
  },
  {
    id: "woolworths-bulk-wok-gp-2026", retailer: "woolworths", retailerName: "Woolworths", regions: ["Gauteng"],
    title: "Bulk wok: julienne stir fry 700g + fresh egg noodles 500g + Thai coconut sauce 225g",
    price: "All 3 for R125", priceCents: 12500, terms: "Sweet & sour or peanut Asian sauce also available as options. Check branch availability and retailer terms.",
    start: "2026-12-07", end: "2026-12-20", source: "https://www.woolworths.co.za/images/elasticera/New_Site/Food/TDD%20GP.pdf",
  },
  {
    id: "shoprite-coke-online-2026", retailer: "shoprite", retailerName: "Shoprite", regions: ["Gauteng"],
    title: "Coca-Cola Original Taste Less Sugar 2L", price: "2 for R50", priceCents: 5000,
    terms: "Online product listing; price, loyalty conditions and availability may vary by location. Check your store before buying.",
    start: "2026-12-08", end: "2026-12-27", source: "https://www.shoprite.co.za/product/coca-cola-original-taste-less-sugar-soft-drink-2l-10136669EA",
  },
  {
    id: "game-oats-2026", retailer: "game", retailerName: "Game", regions: ["Gauteng"],
    title: "Bokomo oats 1kg", price: "2 for R75", priceCents: 7500,
    terms: "More 4 Less online offer; check local availability and terms. No loyalty card required according to Game.",
    start: "2026-12-08", end: "2027-01-31", source: "https://www.game.co.za/event/more4less",
  },
  ...catalogueMultibuys,
  ...pnpCatalogueMultibuys,
  ...pnpWeeklyCombos,
  ...gameCatalogueMultibuys,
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
  { id: "game-gp", retailer: "game", retailerName: "Game", regions: ["Gauteng"], title: "More 4 Less • check local participation", start: "2026-11-01", end: "2027-01-31", source: "https://www.game.co.za/event/more4less" },
];

/** Date-only leaflet validity is inclusive in South Africa (UTC+2). */
export function isOfferActive(item: { start: string; end: string }, now: Date): boolean {
  const time = now.getTime();
  return time >= Date.parse(`${item.start}T00:00:00+02:00`) && time < Date.parse(`${item.end}T23:59:59.999+02:00`) + 1;
}

export function selectVerified<T extends { retailer: string; regions: SaRegion[]; start: string; end: string }>(items: T[], region: SaRegion, stores: string[], now: Date): T[] {
  return items.filter((item) => region === "Gauteng" && stores.includes(item.retailer) && item.regions.includes(region) && isOfferActive(item, now));
}

/** Filter already active, region- and store-scoped offers for the combos view. */
export function filterCatalogueOffers(offers: VerifiedOffer[], query: string, retailer: string): VerifiedOffer[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return offers.filter((offer) =>
    (retailer === "all" || offer.retailer === retailer) &&
    tokens.every((token) => `${offer.title} ${offer.retailerName} ${offer.terms} ${offer.price}`.toLowerCase().includes(token))
  );
}
