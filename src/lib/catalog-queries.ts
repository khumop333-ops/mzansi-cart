import crypto from "crypto";
import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  aisles,
  basketItems,
  crowdsourcedSubmissions,
  flyersAndSpecials,
  priceAlerts,
  priceHistory,
  products,
  retailers,
  savedBaskets,
  storePrices,
  type FlyerSpecial,
  type SaRegion,
} from "@/db/schema";
import {
  buildStoreCheckoutPlan,
  calculateUnitPrice,
  formatStoreListsForWhatsApp,
  getEffectivePrice,
  rankSpecialDeals,
  type CatalogSortMode,
  type ProductSummaryInput,
  type RankedProductDeal,
  type RetailerInfo,
  type StoreCheckoutPlan,
  type StorePriceInput,
  type TrolleyLineInput,
} from "@/lib/pricing-engine";
import { invalidateCatalogCache, withCache } from "@/lib/cache";
import { parsePackSizeAndUnits } from "@/jobs/adapters/types";
import { runPriceAlertSweep } from "@/jobs/check-price-alerts";

// ---------------------------------------------------------------------------
// Base Catalog Loader (Cached)
// ---------------------------------------------------------------------------

interface HydratedCatalogEntry {
  product: ProductSummaryInput;
  storePrices: StorePriceInput[];
}

async function loadFullHydratedCatalog(): Promise<{
  entries: HydratedCatalogEntry[];
  retailers: RetailerInfo[];
  aisles: {
    id: number;
    slug: string;
    name: string;
    iconKey: string;
    sortOrder: number;
    isAgeRestricted: boolean;
  }[];
}> {
  // Legacy storePrices contain demo and unverified data with no regional scope.
  // Fail closed until a verified regional feed and explicit provenance exist.
  const { RETAILER_CATALOG, AISLE_DEFINITIONS } = await import("@/lib/constants");
  return {
    entries: [],
    retailers: RETAILER_CATALOG.map((r, i) => ({ id: i + 1, slug: r.slug, name: r.name, brandColor: r.brandColor, loyaltyProgramName: r.loyaltyProgramName, hasLiquorStore: r.hasLiquorStore })),
    aisles: AISLE_DEFINITIONS.map((a, i) => ({ id: i + 1, slug: a.slug, name: a.name, iconKey: a.iconKey, sortOrder: a.sortOrder, isAgeRestricted: a.isAgeRestricted })),
  };
}

// ---------------------------------------------------------------------------
// Storefront Metadata & Regional Flyers
// ---------------------------------------------------------------------------

export async function getStorefrontMetadata(region: SaRegion = "Gauteng"): Promise<{
  retailers: RetailerInfo[];
  aisles: {
    id: number;
    slug: string;
    name: string;
    iconKey: string;
    sortOrder: number;
    isAgeRestricted: boolean;
    productCount: number;
  }[];
  flyers: (FlyerSpecial & { retailer: RetailerInfo })[];
}> {
  const catalog = await loadFullHydratedCatalog();
  // Legacy flyers may be synthetic or expired. Do not publish them.
  const flyers: (FlyerSpecial & { retailer: RetailerInfo })[] = [];

  const countsByAisle = new Map<string, number>();
  for (const entry of catalog.entries) {
    countsByAisle.set(
      entry.product.aisleSlug,
      (countsByAisle.get(entry.product.aisleSlug) ?? 0) + 1
    );
  }

  return {
    retailers: catalog.retailers,
    aisles: catalog.aisles.map((a) => ({
      ...a,
      productCount:
        a.slug === "all-specials"
          ? catalog.entries.length
          : countsByAisle.get(a.slug) ?? 0,
    })),
    flyers,
  };
}

// ---------------------------------------------------------------------------
// Search & Specials Feed Query
// ---------------------------------------------------------------------------

export interface SearchCatalogParams {
  q?: string;
  aisle?: string;
  specialsOnly?: boolean;
  region?: SaRegion;
  availableStores?: string[];
  loyaltyCards?: string[];
  retailer?: string;
  liquorOnly?: boolean;
  sort?: CatalogSortMode | "ending_soonest";
}

export async function searchCatalogProducts(
  params: SearchCatalogParams
): Promise<{
  deals: RankedProductDeal[];
  totalCount: number;
  activeSpecialsCount: number;
}> {
  const catalog = await loadFullHydratedCatalog();
  const q = params.q?.trim().toLowerCase() ?? "";
  const aisleSlug = params.aisle?.trim().toLowerCase() ?? "";

  const effectiveStores =
    params.retailer && params.retailer.trim()
      ? [params.retailer.trim().toLowerCase()]
      : params.availableStores ?? [];

  const filteredEntries = catalog.entries.filter((entry) => {
    if (params.liquorOnly && entry.product.aisleSlug !== "liquor-beverages") {
      return false;
    }

    if (aisleSlug && aisleSlug !== "all-specials" && aisleSlug !== "all") {
      if (aisleSlug === "combo-deals") {
        if (!entry.product.isCombo && entry.product.aisleSlug !== "combo-deals") {
          return false;
        }
      } else if (entry.product.aisleSlug !== aisleSlug) {
        return false;
      }
    }

    if (q) {
      const searchable = [
        entry.product.canonicalName,
        entry.product.brand,
        entry.product.packSize,
        entry.product.barcode,
        entry.product.aisleName,
      ]
        .join(" ")
        .toLowerCase();
      const tokens = q.split(/\s+/).filter(Boolean);
      const matchesAll = tokens.every((tok) => searchable.includes(tok));
      if (!matchesAll) return false;
    }

    return true;
  });

  const baseSort: CatalogSortMode =
    params.sort && params.sort !== "ending_soonest"
      ? params.sort
      : "specials_first";

  const ranked = rankSpecialDeals(filteredEntries, {
    availableRetailerSlugs: effectiveStores,
    userActiveLoyaltyCards: params.loyaltyCards ?? [],
    specialsOnly: Boolean(params.specialsOnly),
    sort: baseSort,
  });

  if (params.sort === "ending_soonest") {
    ranked.sort((a, b) => {
      const aEnd = a.bestOffer?.validUntil
        ? new Date(a.bestOffer.validUntil).getTime()
        : Number.MAX_SAFE_INTEGER;
      const bEnd = b.bestOffer?.validUntil
        ? new Date(b.bestOffer.validUntil).getTime()
        : Number.MAX_SAFE_INTEGER;
      return aEnd - bEnd;
    });
  }

  const activeSpecialsCount = ranked.filter((d) => d.hasActiveSpecial).length;

  return {
    deals: ranked,
    totalCount: ranked.length,
    activeSpecialsCount,
  };
}

// ---------------------------------------------------------------------------
// Single Product Detail + Cross-Store Matrix + 90-Day Price History
// ---------------------------------------------------------------------------

export interface ProductDetailResponse {
  product: ProductSummaryInput;
  availableOffers: (RankedProductDeal["availableOffers"][number] & {
    isAvailableStore: boolean;
  })[];
  otherChainOffers: (RankedProductDeal["availableOffers"][number] & {
    isAvailableStore: boolean;
  })[];
  historySeries: {
    retailer: RetailerInfo;
    points: {
      dateIso: string;
      priceCents: number;
      wasSpecial: boolean;
    }[];
  }[];
}

export async function getProductDetailWithHistory(
  productId: string,
  options: {
    availableStores?: string[];
    loyaltyCards?: string[];
  } = {}
): Promise<ProductDetailResponse | null> {
  const catalog = await loadFullHydratedCatalog();
  const entry = catalog.entries.find((e) => e.product.id === productId);
  if (!entry) return null;

  const availableSet = new Set(
    (options.availableStores ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean)
  );
  const treatAllAvailable = availableSet.size === 0;

  const evaluatedAll = entry.storePrices
    .map((sp) => {
      const eff = getEffectivePrice(sp, 1, options.loyaltyCards ?? []);
      const unitPrice = calculateUnitPrice(
        eff.effectiveUnitCents,
        entry.product.unitQuantity,
        entry.product.unitType
      );
      const isAvailableStore =
        treatAllAvailable ||
        availableSet.has(sp.retailer.slug.toLowerCase());

      return {
        retailer: sp.retailer,
        regularPriceCents: sp.regularPriceCents,
        currentPriceCents: sp.currentPriceCents,
        loyaltyPriceCents: sp.loyaltyPriceCents,
        effectiveUnitCents: eff.effectiveUnitCents,
        totalForQtyCents: eff.totalCents,
        savingsVsRegularCents: eff.savingsVsRegularCents,
        discountPercent: eff.discountPercent,
        isSpecial: eff.isSpecial,
        appliedPromo: eff.appliedPromo,
        usedLoyaltyCard: eff.usedLoyaltyCard,
        usedMultiBuy: eff.usedMultiBuy,
        multiBuyRule: sp.multiBuyRule,
        specialTag: sp.specialTag,
        validUntil: sp.validUntil ?? null,
        sourceType: sp.sourceType,
        inStock: sp.inStock,
        unitPrice,
        isAvailableStore,
      };
    })
    .sort((a, b) => a.effectiveUnitCents - b.effectiveUnitCents);

  const db = await getDb();
  const rawHistory = await db
    .select()
    .from(priceHistory)
    .where(eq(priceHistory.productId, productId))
    .orderBy(asc(priceHistory.recordedAt));

  const retailerById = new Map(catalog.retailers.map((r) => [r.id, r]));
  const groupedHistory = new Map<
    number,
    {
      retailer: RetailerInfo;
      points: { dateIso: string; priceCents: number; wasSpecial: boolean }[];
    }
  >();

  for (const row of rawHistory) {
    const r = retailerById.get(row.retailerId);
    if (!r) continue;
    let group = groupedHistory.get(row.retailerId);
    if (!group) {
      group = { retailer: r, points: [] };
      groupedHistory.set(row.retailerId, group);
    }
    group.points.push({
      dateIso: row.recordedAt.toISOString().slice(0, 10),
      priceCents: row.recordedPriceCents,
      wasSpecial: row.wasSpecial,
    });
  }

  return {
    product: entry.product,
    availableOffers: evaluatedAll.filter((o) => o.isAvailableStore),
    otherChainOffers: evaluatedAll.filter((o) => !o.isAvailableStore),
    historySeries: Array.from(groupedHistory.values()),
  };
}

// ---------------------------------------------------------------------------
// Trolley Checkout & Store-by-Store Checklist Builder
// ---------------------------------------------------------------------------

export async function computeTrolleyCheckout(input: {
  items: {
    productId: string;
    quantity: number;
    selectedRetailerSlug?: string | null;
  }[];
  availableRetailerSlugs: string[];
  activeLoyaltyCards: string[];
  shareUrl?: string;
  region?: SaRegion;
}): Promise<{
  plan: StoreCheckoutPlan;
  whatsappText: string;
  whatsappUrl: string;
}> {
  const { offerToTrolleyLine } = await import("@/lib/offer-trolley");
  const { comparisonToTrolleyLine } = await import("@/lib/comparison-trolley");
  const lines: TrolleyLineInput[] = input.items.map((item) =>
    (() => {
      const line = item.productId.startsWith("compare:")
        ? comparisonToTrolleyLine(item, input.region ?? "Gauteng", new Date())
        : offerToTrolleyLine(item, input.region ?? "Gauteng", new Date());
      return input.availableRetailerSlugs.length ? line : { ...line, storePrices: [] };
    })()
  );

  const plan = buildStoreCheckoutPlan(
    lines,
    input.availableRetailerSlugs,
    input.activeLoyaltyCards
  );

  const formatted = formatStoreListsForWhatsApp(plan, {
    shareUrl: input.shareUrl,
  });

  const unavailable = plan.unfulfilledItems.length
    ? `\n\nUnavailable or expired (not included in total):\n${plan.unfulfilledItems.map((item) => `• ${item.canonicalName}`).join("\n")}`
    : "";
  const text = formatted.text + unavailable;
  return { plan, whatsappText: text, whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}` };

}

// ---------------------------------------------------------------------------
// Saved & Shareable Baskets
// ---------------------------------------------------------------------------

export async function createSavedBasket(input: {
  userId?: string | null;
  name: string;
  availableRetailerSlugs: string[];
  items: {
    productId: string;
    quantity: number;
    selectedRetailerSlug?: string | null;
  }[];
}): Promise<{ id: string; shareToken: string }> {
  throw new Error("Shareable links are unavailable until verified offers can be stored safely.");
}

export async function getSavedBasketByToken(
  shareToken: string,
  activeLoyaltyCards: string[] = [
    "Xtra Savings",
    "Smart Shopper",
    "B-Rewards",
    "WRewards",
    "SPAR Rewards",
  ]
) {
  if (shareToken === "month-end-mzansi") return null;
  const db = await getDb();
  const [basket] = await db
    .select()
    .from(savedBaskets)
    .where(eq(savedBaskets.shareToken, shareToken))
    .limit(1);

  if (!basket) return null;

  const rows = await db
    .select()
    .from(basketItems)
    .where(eq(basketItems.basketId, basket.id));

  const checkout = await computeTrolleyCheckout({
    items: rows.map((r) => ({
      productId: r.productId,
      quantity: r.quantity,
      selectedRetailerSlug: r.selectedRetailerSlug,
    })),
    availableRetailerSlugs: basket.availableRetailerSlugs,
    activeLoyaltyCards,
  });

  return {
    basket,
    rawItems: rows,
    ...checkout,
  };
}

// ---------------------------------------------------------------------------
// Price Alerts
// ---------------------------------------------------------------------------

export async function createPriceAlertRecord(input: {
  userId?: string | null;
  contactEmail?: string | null;
  productId: string;
  targetPriceCents: number;
}) {
  const db = await getDb();
  const [alert] = await db
    .insert(priceAlerts)
    .values({
      userId: input.userId ?? null,
      contactEmail: input.contactEmail ?? null,
      productId: input.productId,
      targetPriceCents: input.targetPriceCents,
      isActive: true,
    })
    .returning();
  return alert;
}

// ---------------------------------------------------------------------------
// Crowdsourced Submissions & Admin Moderation Queue
// ---------------------------------------------------------------------------

export async function createCrowdsourcedSubmissionRecord(input: {
  userId?: string | null;
  retailerSlug: string;
  productId?: string | null;
  rawProductName: string;
  packSize?: string | null;
  aisleSlug?: string | null;
  submittedPriceCents: number;
  regularPriceCents?: number | null;
  isSpecial: boolean;
  isLoyalty: boolean;
  proofImageUrl: string;
}) {
  const db = await getDb();
  const [retailer] = await db
    .select()
    .from(retailers)
    .where(eq(retailers.slug, input.retailerSlug))
    .limit(1);

  if (!retailer) {
    throw new Error(`Unknown retailer '${input.retailerSlug}'`);
  }

  const [created] = await db
    .insert(crowdsourcedSubmissions)
    .values({
      userId: input.userId ?? null,
      retailerId: retailer.id,
      productId: input.productId ?? null,
      rawProductName: input.rawProductName.trim(),
      packSize: input.packSize ?? null,
      aisleSlug: input.aisleSlug ?? "pantry-staples",
      submittedPriceCents: input.submittedPriceCents,
      regularPriceCents: input.regularPriceCents ?? null,
      isSpecial: input.isSpecial,
      isLoyalty: input.isLoyalty,
      submissionSource: "shopper",
      proofImageUrl: input.proofImageUrl,
      status: "pending",
    })
    .returning();

  return created;
}

export async function getAdminReviewQueue() {
  const db = await getDb();
  const [submissions, allRetailers, allProducts, flyers] = await Promise.all([
    db
      .select()
      .from(crowdsourcedSubmissions)
      .orderBy(desc(crowdsourcedSubmissions.createdAt)),
    db.select().from(retailers),
    db.select().from(products),
    db
      .select()
      .from(flyersAndSpecials)
      .orderBy(desc(flyersAndSpecials.validUntil)),
  ]);

  const retailerById = new Map(allRetailers.map((r) => [r.id, r]));
  const productById = new Map(allProducts.map((p) => [p.id, p]));

  return {
    submissions: submissions.map((s) => ({
      ...s,
      retailer: retailerById.get(s.retailerId) ?? null,
      matchedProduct: s.productId ? productById.get(s.productId) ?? null : null,
    })),
    flyers: flyers.map((f) => ({
      ...f,
      retailer: retailerById.get(f.retailerId) ?? null,
    })),
  };
}

export async function moderateSubmission(
  submissionId: string,
  decision: "approved" | "rejected"
) {
  const db = await getDb();
  const [submission] = await db
    .select()
    .from(crowdsourcedSubmissions)
    .where(eq(crowdsourcedSubmissions.id, submissionId))
    .limit(1);

  if (!submission) {
    return null;
  }

  if (decision === "rejected") {
    const [updated] = await db
      .update(crowdsourcedSubmissions)
      .set({ status: "rejected" })
      .where(eq(crowdsourcedSubmissions.id, submissionId))
      .returning();
    return { submission: updated, publishedProductId: null };
  }

  // Approve & publish into live store_prices!
  let targetProductId = submission.productId;

  if (!targetProductId) {
    const allAisles = await db.select().from(aisles);
    const targetAisle =
      allAisles.find((a) => a.slug === submission.aisleSlug) ??
      allAisles.find((a) => a.slug === "pantry-staples") ??
      allAisles[0]!;

    const parsedUnits = parsePackSizeAndUnits(
      `${submission.rawProductName} ${submission.packSize ?? ""}`
    );

    const [createdProduct] = await db
      .insert(products)
      .values({
        barcode: `600888${Math.floor(1000000 + Math.random() * 8999999)}`,
        canonicalName: submission.rawProductName,
        brand: submission.rawProductName.split(" ")[0] ?? "Mzansi",
        packSize: submission.packSize ?? parsedUnits.packSize,
        unitQuantity: String(parsedUnits.unitQuantity),
        unitType: parsedUnits.unitType,
        aisleId: targetAisle.id,
        imageUrl: "illustration:pantry-tastic",
        isCombo: targetAisle.slug === "combo-deals",
      })
      .returning();

    targetProductId = createdProduct!.id;
  }

  // Check existing store price to preserve regularPriceCents if not provided
  const [existingOffer] = await db
    .select()
    .from(storePrices)
    .where(
      and(
        eq(storePrices.productId, targetProductId),
        eq(storePrices.retailerId, submission.retailerId)
      )
    )
    .limit(1);

  const regularCents = Math.max(
    submission.regularPriceCents ??
      existingOffer?.regularPriceCents ??
      submission.submittedPriceCents,
    submission.submittedPriceCents
  );

  const currentCents = submission.isLoyalty
    ? Math.max(
        submission.submittedPriceCents,
        existingOffer?.currentPriceCents ?? regularCents
      )
    : submission.submittedPriceCents;

  const loyaltyCents = submission.isLoyalty
    ? submission.submittedPriceCents
    : null;

  const discountPercent =
    regularCents > submission.submittedPriceCents
      ? Math.round(
          ((regularCents - submission.submittedPriceCents) / regularCents) * 100
        )
      : null;

  const sourceType =
    submission.submissionSource === "leaflet_ocr"
      ? "leaflet_ocr"
      : "crowdsourced_verified";

  await db
    .insert(storePrices)
    .values({
      productId: targetProductId,
      retailerId: submission.retailerId,
      regularPriceCents: regularCents,
      currentPriceCents: currentCents,
      loyaltyPriceCents: loyaltyCents,
      isOnSpecial: submission.isSpecial,
      discountPercent,
      multiBuyRule: existingOffer?.multiBuyRule ?? null,
      specialTag:
        submission.submissionSource === "leaflet_ocr"
          ? "Pamphlet Verified"
          : "Shopper Verified",
      validFrom: new Date(),
      validUntil: submission.isSpecial
        ? new Date(Date.now() + 6 * 24 * 60 * 60 * 1000)
        : null,
      sourceType,
      inStock: true,
      lastVerifiedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [storePrices.productId, storePrices.retailerId],
      set: {
        regularPriceCents: regularCents,
        currentPriceCents: currentCents,
        loyaltyPriceCents: loyaltyCents,
        isOnSpecial: submission.isSpecial,
        discountPercent,
        specialTag:
          submission.submissionSource === "leaflet_ocr"
            ? "Pamphlet Verified"
            : "Shopper Verified",
        sourceType,
        inStock: true,
        lastVerifiedAt: new Date(),
      },
    });

  await db.insert(priceHistory).values({
    productId: targetProductId,
    retailerId: submission.retailerId,
    recordedPriceCents: submission.submittedPriceCents,
    wasSpecial: submission.isSpecial,
    wasLoyaltyPrice: submission.isLoyalty,
    recordedAt: new Date(),
  });

  const [updated] = await db
    .update(crowdsourcedSubmissions)
    .set({ status: "approved", productId: targetProductId })
    .where(eq(crowdsourcedSubmissions.id, submissionId))
    .returning();

  await invalidateCatalogCache();
  await runPriceAlertSweep([targetProductId]);

  return {
    submission: updated,
    publishedProductId: targetProductId,
  };
}
