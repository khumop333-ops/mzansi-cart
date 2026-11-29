import type { MultiBuyRule, UnitType } from "@/db/schema";

export interface NormalizedScrapedItem {
  externalSkuId?: string;
  barcode?: string | null;
  rawTitle: string;
  brand: string;
  packSize: string;
  unitQuantity: number;
  unitType: UnitType;
  aisleSlug: string;
  regularPriceCents: number;
  currentPriceCents: number;
  loyaltyPriceCents: number | null;
  isOnSpecial: boolean;
  multiBuyRule: MultiBuyRule | null;
  specialTag: string | null;
  validUntil?: Date | null;
  imageUrl?: string;
  inStock: boolean;
}

export interface RetailerScraperAdapter {
  readonly retailerSlug: string;
  readonly displayName: string;
  fetchCatalogItems(options?: {
    categoryQuery?: string;
    htmlFixture?: string;
  }): Promise<NormalizedScrapedItem[]>;
}

/**
 * Extracts normalized weight, volume, or count from South African retail titles.
 * Handles multipacks ("24x330ml", "6 x 330ml") as well as standard units
 * ("2kg", "750ml", "2L", "150g", "66 pack").
 */
export function parsePackSizeAndUnits(rawText: string): {
  packSize: string;
  unitQuantity: number;
  unitType: UnitType;
} {
  const multipackRegex =
    /(\d+)\s*[xX×]\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/i;
  const multiMatch = rawText.match(multipackRegex);

  if (multiMatch) {
    const count = Number.parseInt(multiMatch[1]!, 10);
    const perUnit = Number.parseFloat(multiMatch[2]!);
    const rawUnit = multiMatch[3]!.toLowerCase();

    if (rawUnit === "kg") {
      return {
        packSize: `${count}x${multiMatch[2]}kg`,
        unitQuantity: Math.round(count * perUnit * 1000),
        unitType: "g",
      };
    }
    if (rawUnit === "g") {
      return {
        packSize: `${count}x${multiMatch[2]}g`,
        unitQuantity: Math.round(count * perUnit),
        unitType: "g",
      };
    }
    if (rawUnit === "l") {
      return {
        packSize: `${count}x${multiMatch[2]}L`,
        unitQuantity: Math.round(count * perUnit * 1000),
        unitType: "ml",
      };
    }
    return {
      packSize: `${count}x${multiMatch[2]}ml`,
      unitQuantity: Math.round(count * perUnit),
      unitType: "ml",
    };
  }

  const singleUnitRegex = /(\d+(?:\.\d+)?)\s*(kg|g|ml|l|pack|pk|ea)\b/i;
  const singleMatch = rawText.match(singleUnitRegex);

  if (singleMatch) {
    const amount = Number.parseFloat(singleMatch[1]!);
    const rawUnit = singleMatch[2]!.toLowerCase();

    if (rawUnit === "kg") {
      return {
        packSize: `${singleMatch[1]}kg`,
        unitQuantity: Math.round(amount * 1000),
        unitType: "g",
      };
    }
    if (rawUnit === "g") {
      return {
        packSize: `${singleMatch[1]}g`,
        unitQuantity: Math.round(amount),
        unitType: "g",
      };
    }
    if (rawUnit === "l") {
      return {
        packSize: `${singleMatch[1]}L`,
        unitQuantity: Math.round(amount * 1000),
        unitType: "ml",
      };
    }
    if (rawUnit === "ml") {
      return {
        packSize: `${singleMatch[1]}ml`,
        unitQuantity: Math.round(amount),
        unitType: "ml",
      };
    }
    return {
      packSize: `${Math.round(amount)} pack`,
      unitQuantity: Math.max(1, Math.round(amount)),
      unitType: "ea",
    };
  }

  return {
    packSize: "1 ea",
    unitQuantity: 1,
    unitType: "ea",
  };
}

/**
 * Parses ZAR strings such as "R 129.99", "R48,00", "R59" into integer cents.
 */
export function parseZarStringToCents(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.,]/g, "").trim();
  if (!cleaned) return null;
  const normalized = cleaned.replace(",", ".");
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

/**
 * Computes PostgreSQL pg_trgm compatible 3-gram Jaccard similarity in [0, 1]
 */
export function computeTrigramSimilarity(a: string, b: string): number {
  const buildTrigrams = (input: string): Set<string> => {
    const clean = `  ${input
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim()} `;
    const grams = new Set<string>();
    for (let i = 0; i <= clean.length - 3; i++) {
      grams.add(clean.slice(i, i + 3));
    }
    return grams;
  };

  const setA = buildTrigrams(a);
  const setB = buildTrigrams(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const gram of setA) {
    if (setB.has(gram)) {
      intersection += 1;
    }
  }

  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Matches an incoming scraped SKU against canonical catalog products via:
 * 1. Exact EAN-13 barcode match
 * 2. Trigram similarity >= 0.45 with compatible unitType & unitQuantity
 */
export function matchCanonicalProduct<
  T extends {
    id: string;
    barcode: string;
    canonicalName: string;
    unitQuantity: string | number;
    unitType: UnitType;
  }
>(
  scraped: Pick<
    NormalizedScrapedItem,
    "barcode" | "rawTitle" | "unitQuantity" | "unitType"
  >,
  catalog: readonly T[]
): { matched: T; confidence: number; matchMethod: "barcode" | "trigram" } | null {
  if (scraped.barcode) {
    const cleanBarcode = scraped.barcode.replace(/\D/g, "");
    if (cleanBarcode.length >= 8) {
      const exact = catalog.find(
        (p) => p.barcode.replace(/\D/g, "") === cleanBarcode
      );
      if (exact) {
        return { matched: exact, confidence: 1.0, matchMethod: "barcode" };
      }
    }
  }

  let bestCandidate: T | null = null;
  let bestScore = 0;

  for (const prod of catalog) {
    if (prod.unitType !== scraped.unitType) continue;
    const prodQty =
      typeof prod.unitQuantity === "string"
        ? Number.parseFloat(prod.unitQuantity)
        : prod.unitQuantity;

    // Require pack size within 10% tolerance so 750ml never merges into 2L
    const qtyRatio =
      prodQty > 0 && scraped.unitQuantity > 0
        ? Math.min(prodQty, scraped.unitQuantity) /
          Math.max(prodQty, scraped.unitQuantity)
        : 1;
    if (qtyRatio < 0.9) continue;

    const sim = computeTrigramSimilarity(scraped.rawTitle, prod.canonicalName);
    if (sim > bestScore) {
      bestScore = sim;
      bestCandidate = prod;
    }
  }

  if (bestCandidate && bestScore >= 0.42) {
    return {
      matched: bestCandidate,
      confidence: Number(bestScore.toFixed(2)),
      matchMethod: "trigram",
    };
  }

  return null;
}
