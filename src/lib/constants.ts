import type { SaRegion } from "@/db/schema";

export const SA_REGIONS: readonly SaRegion[] = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape",
  "National",
] as const;

export interface RetailerMeta {
  slug: string;
  name: string;
  shortName: string;
  brandColor: string;
  loyaltyProgramName: string;
  hasLiquorStore: boolean;
  isDefaultActive: boolean;
  tagline: string;
}

export const RETAILER_CATALOG: readonly RetailerMeta[] = [
  {
    slug: "shoprite",
    name: "Shoprite",
    shortName: "Shoprite",
    brandColor: "#E1251B",
    loyaltyProgramName: "Xtra Savings",
    hasLiquorStore: true,
    isDefaultActive: true,
    tagline: "Lower prices you can trust always",
  },
  {
    slug: "checkers",
    name: "Checkers",
    shortName: "Checkers",
    brandColor: "#00857A",
    loyaltyProgramName: "Xtra Savings",
    hasLiquorStore: true,
    isDefaultActive: true,
    tagline: "Better and better • Sixty60",
  },
  {
    slug: "pick-n-pay",
    name: "Pick n Pay",
    shortName: "PnP",
    brandColor: "#004B8D",
    loyaltyProgramName: "Smart Shopper",
    hasLiquorStore: true,
    isDefaultActive: true,
    tagline: "Inspired by you • asap!",
  },
  {
    slug: "boxer",
    name: "Boxer",
    shortName: "Boxer",
    brandColor: "#D9232E",
    loyaltyProgramName: "B-Rewards",
    hasLiquorStore: true,
    isDefaultActive: true,
    tagline: "Never pay more than the Boxer price",
  },
  {
    slug: "woolworths",
    name: "Woolworths",
    shortName: "Woolies",
    brandColor: "#1F2937",
    loyaltyProgramName: "WRewards",
    hasLiquorStore: false,
    isDefaultActive: true,
    tagline: "The difference • WCellar",
  },
  {
    slug: "spar",
    name: "SPAR",
    shortName: "SPAR",
    brandColor: "#007A3D",
    loyaltyProgramName: "SPAR Rewards",
    hasLiquorStore: true,
    isDefaultActive: true,
    tagline: "My SPAR • TOPS at SPAR",
  },
  {
    slug: "makro",
    name: "Makro",
    shortName: "Makro",
    brandColor: "#003399",
    loyaltyProgramName: "mCard",
    hasLiquorStore: true,
    isDefaultActive: false,
    tagline: "Bulk pantry & liquor warehouse",
  },
  {
    slug: "game",
    name: "Game",
    shortName: "Game",
    brandColor: "#D81B60",
    loyaltyProgramName: "Xtra Savings",
    hasLiquorStore: false,
    isDefaultActive: false,
    tagline: "You've got Game • Price Beat",
  },
] as const;

export const DEFAULT_AVAILABLE_STORES: string[] = RETAILER_CATALOG.filter(
  (r) => r.isDefaultActive
).map((r) => r.slug);

export const LOYALTY_PROGRAMS = [
  {
    name: "Xtra Savings",
    retailerNames: "Shoprite & Checkers",
    color: "#E1251B",
    description: "Instant till-point swipe markdowns at Shoprite & Checkers",
  },
  {
    name: "Smart Shopper",
    retailerNames: "Pick n Pay",
    color: "#004B8D",
    description: "Card-holder instant specials & points at Pick n Pay",
  },
  {
    name: "B-Rewards",
    retailerNames: "Boxer Superstores",
    color: "#D9232E",
    description: "Boxer digital club deals & combo rewards",
  },
  {
    name: "WRewards",
    retailerNames: "Woolworths",
    color: "#1F2937",
    description: "Instant 10%–25% WRewards VIP & multi-buy savings",
  },
  {
    name: "SPAR Rewards",
    retailerNames: "SPAR & TOPS",
    color: "#007A3D",
    description: "Instant electronic coupons across participating SPAR stores",
  },
  {
    name: "mCard",
    retailerNames: "Makro",
    color: "#003399",
    description: "Makro digital card bulk & case deals",
  },
] as const;

export const DEFAULT_LOYALTY_CARDS: string[] = [
  "Xtra Savings",
  "Smart Shopper",
  "B-Rewards",
  "SPAR Rewards",
  "WRewards",
];

export interface AisleDefinition {
  slug: string;
  name: string;
  shortLabel: string;
  iconKey: string;
  sortOrder: number;
  isAgeRestricted: boolean;
}

export const AISLE_DEFINITIONS: readonly AisleDefinition[] = [
  {
    slug: "all-specials",
    name: "All Specials",
    shortLabel: "All Specials",
    iconKey: "percent",
    sortOrder: 0,
    isAgeRestricted: false,
  },
  {
    slug: "sweets-snacks",
    name: "Sweets & Snacks",
    shortLabel: "Sweets & Snacks",
    iconKey: "candy",
    sortOrder: 1,
    isAgeRestricted: false,
  },
  {
    slug: "cleaning",
    name: "Cleaning",
    shortLabel: "Cleaning",
    iconKey: "sparkles",
    sortOrder: 2,
    isAgeRestricted: false,
  },
  {
    slug: "toiletries",
    name: "Toiletries",
    shortLabel: "Toiletries",
    iconKey: "droplets",
    sortOrder: 3,
    isAgeRestricted: false,
  },
  {
    slug: "poultry-meat",
    name: "Poultry & Meat",
    shortLabel: "Poultry & Meat",
    iconKey: "drumstick",
    sortOrder: 4,
    isAgeRestricted: false,
  },
  {
    slug: "bakery",
    name: "Bakery",
    shortLabel: "Bakery",
    iconKey: "croissant",
    sortOrder: 5,
    isAgeRestricted: false,
  },
  {
    slug: "pantry-staples",
    name: "Rice & Pantry",
    shortLabel: "Rice & Pantry",
    iconKey: "wheat",
    sortOrder: 6,
    isAgeRestricted: false,
  },
  {
    slug: "cooking-oils",
    name: "Cooking Oils",
    shortLabel: "Cooking Oils",
    iconKey: "flame",
    sortOrder: 7,
    isAgeRestricted: false,
  },
  {
    slug: "spices-condiments",
    name: "Spices & Condiments",
    shortLabel: "Spices",
    iconKey: "utensils",
    sortOrder: 8,
    isAgeRestricted: false,
  },
  {
    slug: "dairy-eggs",
    name: "Dairy & Fridge",
    shortLabel: "Dairy & Fridge",
    iconKey: "milk",
    sortOrder: 9,
    isAgeRestricted: false,
  },
  {
    slug: "liquor-beverages",
    name: "Liquor & Drinks",
    shortLabel: "Liquor & Drinks",
    iconKey: "wine",
    sortOrder: 10,
    isAgeRestricted: true,
  },
  {
    slug: "combo-deals",
    name: "Combos",
    shortLabel: "Combos",
    iconKey: "layers",
    sortOrder: 11,
    isAgeRestricted: false,
  },
] as const;
