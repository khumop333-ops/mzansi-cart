import type { MultiBuyRule, PriceSourceType, UnitType } from "@/db/schema";
import { formatZar } from "@/lib/format";

// ---------------------------------------------------------------------------
// Shared Domain Interfaces for Pricing & Trolley Engine
// ---------------------------------------------------------------------------

export interface RetailerInfo {
  id: number;
  slug: string;
  name: string;
  brandColor: string;
  loyaltyProgramName: string;
  hasLiquorStore?: boolean;
  logoUrl?: string;
}

export interface StorePriceInput {
  id?: string;
  productId: string;
  retailerId: number;
  retailer: RetailerInfo;
  regularPriceCents: number;
  currentPriceCents: number;
  loyaltyPriceCents: number | null;
  isOnSpecial: boolean;
  discountPercent: number | null;
  multiBuyRule: MultiBuyRule | null;
  specialTag: string | null;
  validFrom?: Date | string | null;
  validUntil?: Date | string | null;
  sourceType?: PriceSourceType;
  inStock: boolean;
}

export interface ProductSummaryInput {
  id: string;
  barcode: string;
  canonicalName: string;
  brand: string;
  packSize: string;
  unitQuantity: number | string;
  unitType: UnitType;
  aisleId: number;
  aisleSlug: string;
  aisleName: string;
  imageUrl: string;
  isCombo: boolean;
}

export interface EffectivePriceResult {
  totalCents: number;
  effectiveUnitCents: number;
  regularUnitCents: number;
  appliedPromo: string | null;
  usedLoyaltyCard: boolean;
  usedMultiBuy: boolean;
  isSpecial: boolean;
  savingsVsRegularCents: number;
  discountPercent: number;
}

export interface UnitPriceResult {
  normalizedCents: number;
  basisLabel: "100g" | "100ml" | "item";
  formatted: string;
}

export type CatalogSortMode =
  | "specials_first"
  | "cheapest"
  | "biggest_discount"
  | "unit_price";

export interface EvaluatedStoreOffer {
  retailer: RetailerInfo;
  regularPriceCents: number;
  currentPriceCents: number;
  loyaltyPriceCents: number | null;
  effectiveUnitCents: number;
  totalForQtyCents: number;
  savingsVsRegularCents: number;
  discountPercent: number;
  isSpecial: boolean;
  appliedPromo: string | null;
  usedLoyaltyCard: boolean;
  usedMultiBuy: boolean;
  multiBuyRule: MultiBuyRule | null;
  specialTag: string | null;
  validUntil: Date | string | null;
  sourceType?: PriceSourceType;
  inStock: boolean;
  unitPrice: UnitPriceResult;
}

export interface RankedProductDeal {
  product: ProductSummaryInput;
  availableOffers: EvaluatedStoreOffer[];
  bestOffer: EvaluatedStoreOffer | null;
  highestRegularCents: number;
  maxSavingsCents: number;
  maxDiscountPercent: number;
  hasActiveSpecial: boolean;
  availableStoreCount: number;
}

export interface TrolleyLineInput {
  product: ProductSummaryInput;
  storePrices: StorePriceInput[];
  quantity: number;
  selectedRetailerSlug?: string | null;
}

export interface TrolleyItemStoreOption {
  retailer: RetailerInfo;
  unitPriceCents: number;
  regularUnitCents: number;
  lineTotalCents: number;
  savingsVsRegularCents: number;
  diffVsCheapestCents: number;
  diffVsSelectedCents: number;
  isSpecial: boolean;
  appliedPromo: string | null;
  usedLoyaltyCard: boolean;
  isCheapest: boolean;
  isSelected: boolean;
}

export interface AssignedTrolleyItem {
  product: ProductSummaryInput;
  quantity: number;
  chosenRetailer: RetailerInfo;
  autoAssigned: boolean;
  requestedRetailerUnavailable: boolean;
  unitPriceCents: number;
  regularUnitCents: number;
  lineTotalCents: number;
  lineSavingsCents: number;
  isSpecial: boolean;
  promoApplied: string | null;
  usedLoyaltyCard: boolean;
  availableOptions: TrolleyItemStoreOption[];
}

export interface StoreShoppingListItem {
  productId: string;
  name: string;
  brand: string;
  aisleName: string;
  aisleSlug: string;
  packSize: string;
  imageUrl: string;
  quantity: number;
  unitPriceCents: number;
  regularUnitCents: number;
  lineTotalCents: number;
  lineSavingsCents: number;
  isSpecial: boolean;
  promoApplied: string | null;
  usedLoyaltyCard: boolean;
  autoAssigned: boolean;
}

export interface StoreShoppingList {
  retailer: RetailerInfo;
  items: StoreShoppingListItem[];
  subtotalCents: number;
  subtotalSavingsCents: number;
  itemCount: number;
  totalUnits: number;
  requiresLoyaltyCard: boolean;
}

export interface SingleStoreComparison {
  retailer: RetailerInfo;
  totalCents: number;
  coveredItemsCount: number;
  missingItemsCount: number;
  canFulfillAll: boolean;
  differenceVsAssignedCents: number;
}

export interface StoreCheckoutPlan {
  availableRetailerSlugs: string[];
  assignedItems: AssignedTrolleyItem[];
  unfulfilledItems: ProductSummaryInput[];
  storeLists: StoreShoppingList[];
  assignedTrolleyTotalCents: number;
  assignedTrolleyRegularTotalCents: number;
  assignedTrolleySavingsVsRegularCents: number;
  optimalAvailableSplitCents: number;
  extraSavingsIfOptimalCents: number;
  cheapestSingleFullStore: SingleStoreComparison | null;
  savingsVsBestSingleStoreCents: number;
  singleStoreTotals: SingleStoreComparison[];
}

// ---------------------------------------------------------------------------
// 1. Available Store Filtering
// ---------------------------------------------------------------------------

/**
 * Filters a product's store prices to only retailers in `availableRetailerSlugs`.
 * If `availableRetailerSlugs` is empty, all stores are treated as available.
 */
export function filterAvailableStores<T extends { retailer: { slug: string } }>(
  prices: readonly T[],
  availableRetailerSlugs: readonly string[]
): T[] {
  if (!availableRetailerSlugs || availableRetailerSlugs.length === 0) {
    return [...prices];
  }
  const normalizedSet = new Set(
    availableRetailerSlugs.map((slug) => slug.trim().toLowerCase()).filter(Boolean)
  );
  if (normalizedSet.size === 0) {
    return [...prices];
  }
  return prices.filter((price) =>
    normalizedSet.has(price.retailer.slug.toLowerCase())
  );
}

// ---------------------------------------------------------------------------
// 3. Effective Price Resolver
// ---------------------------------------------------------------------------

/**
 * Resolves the real till-point price for `quantity` units of an item at a given
 * retailer, accounting for active loyalty cards and multi-buy bundle rules.
 */
export function getEffectivePrice(
  storePrice: StorePriceInput,
  quantity: number,
  userActiveLoyaltyCards: readonly string[] = []
): EffectivePriceResult {
  const safeQty = Math.max(1, Math.floor(quantity));
  const normalizedLoyaltySet = new Set(
    userActiveLoyaltyCards.map((c) => c.trim().toLowerCase())
  );

  const retailerLoyalty = storePrice.retailer.loyaltyProgramName
    .trim()
    .toLowerCase();
  const hasMatchingCard =
    retailerLoyalty.length > 0 && normalizedLoyaltySet.has(retailerLoyalty);

  const canUseLoyalty =
    hasMatchingCard &&
    storePrice.loyaltyPriceCents !== null &&
    storePrice.loyaltyPriceCents < storePrice.currentPriceCents;

  const singleUnitPriceCents = canUseLoyalty
    ? storePrice.loyaltyPriceCents!
    : storePrice.currentPriceCents;

  let totalCents = singleUnitPriceCents * safeQty;
  let usedMultiBuy = false;
  let usedLoyaltyCard = canUseLoyalty;
  let appliedPromo: string | null = null;

  const rule = storePrice.multiBuyRule;
  if (rule && rule.qty > 0 && rule.totalCents > 0 && safeQty >= rule.qty) {
    const batches = Math.floor(safeQty / rule.qty);
    const remainder = safeQty % rule.qty;
    const candidateMultiBuyTotal =
      batches * rule.totalCents + remainder * singleUnitPriceCents;

    if (candidateMultiBuyTotal < totalCents) {
      totalCents = candidateMultiBuyTotal;
      usedMultiBuy = true;
      appliedPromo = `${rule.qty} for ${formatZar(rule.totalCents)}`;
    }
  }

  if (!usedMultiBuy) {
    if (usedLoyaltyCard) {
      appliedPromo = `${storePrice.retailer.loyaltyProgramName} Deal`;
    } else if (storePrice.specialTag) {
      appliedPromo = storePrice.specialTag;
    } else if (storePrice.isOnSpecial) {
      appliedPromo = "On Special";
    }
  } else if (usedLoyaltyCard && safeQty % (rule?.qty ?? 1) > 0) {
    appliedPromo = `${appliedPromo} + ${storePrice.retailer.loyaltyProgramName}`;
  }

  const effectiveUnitCents = Math.round(totalCents / safeQty);
  const regularTotalCents = storePrice.regularPriceCents * safeQty;
  const savingsVsRegularCents = Math.max(0, regularTotalCents - totalCents);

  const computedDiscountPercent =
    storePrice.regularPriceCents > 0 && savingsVsRegularCents > 0
      ? Math.round((savingsVsRegularCents / regularTotalCents) * 100)
      : storePrice.discountPercent ?? 0;

  const isSpecial = Boolean(
    storePrice.isOnSpecial ||
      savingsVsRegularCents > 0 ||
      usedLoyaltyCard ||
      usedMultiBuy
  );

  return {
    totalCents,
    effectiveUnitCents,
    regularUnitCents: storePrice.regularPriceCents,
    appliedPromo,
    usedLoyaltyCard,
    usedMultiBuy,
    isSpecial,
    savingsVsRegularCents,
    discountPercent: computedDiscountPercent,
  };
}

// ---------------------------------------------------------------------------
// 4. Unit Price Normalizer
// ---------------------------------------------------------------------------

/**
 * Normalizes unit prices to R per 100g, R per 100ml, or R per item so shoppers
 * can compare different pack sizes (e.g. 2kg vs 5kg rice, 750ml vs 2L oil).
 */
export function calculateUnitPrice(
  effectiveUnitCents: number,
  unitQuantity: number | string,
  unitType: UnitType
): UnitPriceResult {
  const qty =
    typeof unitQuantity === "string"
      ? Number.parseFloat(unitQuantity)
      : unitQuantity;

  if (!Number.isFinite(qty) || qty <= 0) {
    return {
      normalizedCents: effectiveUnitCents,
      basisLabel: "item",
      formatted: `${formatZar(effectiveUnitCents)} / item`,
    };
  }

  if (unitType === "g") {
    const per100g = Math.round((effectiveUnitCents / qty) * 100);
    return {
      normalizedCents: per100g,
      basisLabel: "100g",
      formatted: `${formatZar(per100g)} / 100g`,
    };
  }

  if (unitType === "ml") {
    const per100ml = Math.round((effectiveUnitCents / qty) * 100);
    return {
      normalizedCents: per100ml,
      basisLabel: "100ml",
      formatted: `${formatZar(per100ml)} / 100ml`,
    };
  }

  const perItem = Math.round(effectiveUnitCents / qty);
  return {
    normalizedCents: perItem,
    basisLabel: "item",
    formatted: `${formatZar(perItem)} / item`,
  };
}

// ---------------------------------------------------------------------------
// 2. Specials Ranking & Savings Calculator
// ---------------------------------------------------------------------------

/**
 * Evaluates and ranks catalog items across the user's available stores,
 * surfacing active specials, savings vs regular shelf price, and % markdowns.
 */
export function rankSpecialDeals(
  catalog: readonly {
    product: ProductSummaryInput;
    storePrices: readonly StorePriceInput[];
  }[],
  options: {
    availableRetailerSlugs?: readonly string[];
    userActiveLoyaltyCards?: readonly string[];
    specialsOnly?: boolean;
    sort?: CatalogSortMode;
  } = {}
): RankedProductDeal[] {
  const {
    availableRetailerSlugs = [],
    userActiveLoyaltyCards = [],
    specialsOnly = false,
    sort = "specials_first",
  } = options;

  const evaluated: RankedProductDeal[] = [];

  for (const entry of catalog) {
    const filteredPrices = filterAvailableStores(
      entry.storePrices,
      availableRetailerSlugs
    ).filter((sp) => sp.inStock);

    if (filteredPrices.length === 0) {
      continue;
    }

    const offers: EvaluatedStoreOffer[] = filteredPrices
      .map((sp) => {
        const eff = getEffectivePrice(sp, 1, userActiveLoyaltyCards);
        const unitPrice = calculateUnitPrice(
          eff.effectiveUnitCents,
          entry.product.unitQuantity,
          entry.product.unitType
        );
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
        };
      })
      .sort((a, b) => {
        if (a.effectiveUnitCents !== b.effectiveUnitCents) {
          return a.effectiveUnitCents - b.effectiveUnitCents;
        }
        return b.discountPercent - a.discountPercent;
      });

    const bestOffer = offers[0] ?? null;
    const hasActiveSpecial = offers.some((o) => o.isSpecial);

    if (specialsOnly && !hasActiveSpecial) {
      continue;
    }

    const highestRegularCents = Math.max(
      ...offers.map((o) => o.regularPriceCents)
    );
    const maxSavingsCents = bestOffer
      ? Math.max(
          bestOffer.savingsVsRegularCents,
          highestRegularCents - bestOffer.effectiveUnitCents
        )
      : 0;
    const maxDiscountPercent = Math.max(
      ...offers.map((o) => o.discountPercent),
      0
    );

    evaluated.push({
      product: entry.product,
      availableOffers: offers,
      bestOffer,
      highestRegularCents,
      maxSavingsCents,
      maxDiscountPercent,
      hasActiveSpecial,
      availableStoreCount: offers.length,
    });
  }

  evaluated.sort((a, b) => {
    if (sort === "cheapest") {
      return (
        (a.bestOffer?.effectiveUnitCents ?? Number.MAX_SAFE_INTEGER) -
        (b.bestOffer?.effectiveUnitCents ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sort === "biggest_discount") {
      if (b.maxDiscountPercent !== a.maxDiscountPercent) {
        return b.maxDiscountPercent - a.maxDiscountPercent;
      }
      return b.maxSavingsCents - a.maxSavingsCents;
    }
    if (sort === "unit_price") {
      return (
        (a.bestOffer?.unitPrice.normalizedCents ?? Number.MAX_SAFE_INTEGER) -
        (b.bestOffer?.unitPrice.normalizedCents ?? Number.MAX_SAFE_INTEGER)
      );
    }

    // Default: specials_first
    if (a.hasActiveSpecial !== b.hasActiveSpecial) {
      return a.hasActiveSpecial ? -1 : 1;
    }
    if (b.maxDiscountPercent !== a.maxDiscountPercent) {
      return b.maxDiscountPercent - a.maxDiscountPercent;
    }
    return b.maxSavingsCents - a.maxSavingsCents;
  });

  return evaluated;
}

// ---------------------------------------------------------------------------
// 5. Manual Store Assignment + Trolley & Checkout List Builder
// ---------------------------------------------------------------------------

/**
 * Builds the complete trolley assignment & store-by-store shopping checklists:
 * - Strictly respects `availableRetailerSlugs`
 * - Uses per-item `selectedRetailerSlug` if valid & available; else auto-assigns cheapest available store
 * - Produces grouped `StoreShoppingList[]` + single-store vs split savings comparisons
 */
export function buildStoreCheckoutPlan(
  items: readonly TrolleyLineInput[],
  availableRetailerSlugs: readonly string[] = [],
  userActiveLoyaltyCards: readonly string[] = []
): StoreCheckoutPlan {
  const assignedItems: AssignedTrolleyItem[] = [];
  const unfulfilledItems: ProductSummaryInput[] = [];

  // Track every available retailer encountered for single-store comparison
  const availableRetailerMap = new Map<string, RetailerInfo>();

  for (const line of items) {
    const safeQty = Math.max(1, Math.floor(line.quantity));
    const availablePrices = filterAvailableStores(
      line.storePrices,
      availableRetailerSlugs
    ).filter((sp) => sp.inStock);

    for (const sp of availablePrices) {
      availableRetailerMap.set(sp.retailer.slug, sp.retailer);
    }

    if (availablePrices.length === 0) {
      unfulfilledItems.push(line.product);
      continue;
    }

    const evaluatedOptions = availablePrices
      .map((sp) => {
        const eff = getEffectivePrice(sp, safeQty, userActiveLoyaltyCards);
        return {
          retailer: sp.retailer,
          eff,
        };
      })
      .sort((a, b) => {
        if (a.eff.totalCents !== b.eff.totalCents) {
          return a.eff.totalCents - b.eff.totalCents;
        }
        return b.eff.savingsVsRegularCents - a.eff.savingsVsRegularCents;
      });

    const cheapest = evaluatedOptions[0]!;
    const requestedSlug = line.selectedRetailerSlug?.trim().toLowerCase() ?? null;

    const explicitMatch = requestedSlug
      ? evaluatedOptions.find(
          (opt) => opt.retailer.slug.toLowerCase() === requestedSlug
        )
      : undefined;

    const chosen = explicitMatch ?? cheapest;
    const autoAssigned = !explicitMatch;
    const requestedRetailerUnavailable = Boolean(
      requestedSlug && !explicitMatch
    );

    const availableOptions: TrolleyItemStoreOption[] = evaluatedOptions.map(
      (opt) => ({
        retailer: opt.retailer,
        unitPriceCents: opt.eff.effectiveUnitCents,
        regularUnitCents: opt.eff.regularUnitCents,
        lineTotalCents: opt.eff.totalCents,
        savingsVsRegularCents: opt.eff.savingsVsRegularCents,
        diffVsCheapestCents: opt.eff.totalCents - cheapest.eff.totalCents,
        diffVsSelectedCents: opt.eff.totalCents - chosen.eff.totalCents,
        isSpecial: opt.eff.isSpecial,
        appliedPromo: opt.eff.appliedPromo,
        usedLoyaltyCard: opt.eff.usedLoyaltyCard,
        isCheapest: opt.retailer.slug === cheapest.retailer.slug,
        isSelected: opt.retailer.slug === chosen.retailer.slug,
      })
    );

    assignedItems.push({
      product: line.product,
      quantity: safeQty,
      chosenRetailer: chosen.retailer,
      autoAssigned,
      requestedRetailerUnavailable,
      unitPriceCents: chosen.eff.effectiveUnitCents,
      regularUnitCents: chosen.eff.regularUnitCents,
      lineTotalCents: chosen.eff.totalCents,
      lineSavingsCents: chosen.eff.savingsVsRegularCents,
      isSpecial: chosen.eff.isSpecial,
      promoApplied: chosen.eff.appliedPromo,
      usedLoyaltyCard: chosen.eff.usedLoyaltyCard,
      availableOptions,
    });
  }

  // Group assigned items by chosen store
  const groupedByStore = new Map<string, StoreShoppingList>();

  for (const assigned of assignedItems) {
    const slug = assigned.chosenRetailer.slug;
    let group = groupedByStore.get(slug);
    if (!group) {
      group = {
        retailer: assigned.chosenRetailer,
        items: [],
        subtotalCents: 0,
        subtotalSavingsCents: 0,
        itemCount: 0,
        totalUnits: 0,
        requiresLoyaltyCard: false,
      };
      groupedByStore.set(slug, group);
    }

    group.items.push({
      productId: assigned.product.id,
      name: assigned.product.canonicalName,
      brand: assigned.product.brand,
      aisleName: assigned.product.aisleName,
      aisleSlug: assigned.product.aisleSlug,
      packSize: assigned.product.packSize,
      imageUrl: assigned.product.imageUrl,
      quantity: assigned.quantity,
      unitPriceCents: assigned.unitPriceCents,
      regularUnitCents: assigned.regularUnitCents,
      lineTotalCents: assigned.lineTotalCents,
      lineSavingsCents: assigned.lineSavingsCents,
      isSpecial: assigned.isSpecial,
      promoApplied: assigned.promoApplied,
      usedLoyaltyCard: assigned.usedLoyaltyCard,
      autoAssigned: assigned.autoAssigned,
    });

    group.subtotalCents += assigned.lineTotalCents;
    group.subtotalSavingsCents += assigned.lineSavingsCents;
    group.itemCount += 1;
    group.totalUnits += assigned.quantity;
    if (assigned.usedLoyaltyCard) {
      group.requiresLoyaltyCard = true;
    }
  }

  const storeLists = Array.from(groupedByStore.values()).sort(
    (a, b) => b.subtotalCents - a.subtotalCents
  );

  const assignedTrolleyTotalCents = assignedItems.reduce(
    (sum, item) => sum + item.lineTotalCents,
    0
  );
  const assignedTrolleyRegularTotalCents = assignedItems.reduce(
    (sum, item) => sum + item.regularUnitCents * item.quantity,
    0
  );
  const assignedTrolleySavingsVsRegularCents = assignedItems.reduce(
    (sum, item) => sum + item.lineSavingsCents,
    0
  );

  const optimalAvailableSplitCents = assignedItems.reduce((sum, item) => {
    const cheapestOpt =
      item.availableOptions.find((o) => o.isCheapest) ??
      item.availableOptions[0];
    return sum + (cheapestOpt ? cheapestOpt.lineTotalCents : item.lineTotalCents);
  }, 0);

  const extraSavingsIfOptimalCents = Math.max(
    0,
    assignedTrolleyTotalCents - optimalAvailableSplitCents
  );

  // Single-store comparison across available retailers
  const totalFulfillableItems = assignedItems.length;
  const singleStoreTotals: SingleStoreComparison[] = [];

  for (const [slug, retailer] of availableRetailerMap.entries()) {
    let storeTotalCents = 0;
    let coveredItemsCount = 0;

    for (const item of assignedItems) {
      const opt = item.availableOptions.find((o) => o.retailer.slug === slug);
      if (opt) {
        storeTotalCents += opt.lineTotalCents;
        coveredItemsCount += 1;
      }
    }

    const missingItemsCount = totalFulfillableItems - coveredItemsCount;
    const canFulfillAll =
      totalFulfillableItems > 0 && missingItemsCount === 0;

    singleStoreTotals.push({
      retailer,
      totalCents: storeTotalCents,
      coveredItemsCount,
      missingItemsCount,
      canFulfillAll,
      differenceVsAssignedCents: storeTotalCents - assignedTrolleyTotalCents,
    });
  }

  singleStoreTotals.sort((a, b) => {
    if (a.canFulfillAll !== b.canFulfillAll) {
      return a.canFulfillAll ? -1 : 1;
    }
    if (b.coveredItemsCount !== a.coveredItemsCount) {
      return b.coveredItemsCount - a.coveredItemsCount;
    }
    return a.totalCents - b.totalCents;
  });

  const cheapestSingleFullStore =
    singleStoreTotals.find((s) => s.canFulfillAll) ?? null;

  const savingsVsBestSingleStoreCents = cheapestSingleFullStore
    ? Math.max(
        0,
        cheapestSingleFullStore.totalCents - assignedTrolleyTotalCents
      )
    : 0;

  return {
    availableRetailerSlugs:
      availableRetailerSlugs.length > 0
        ? [...availableRetailerSlugs]
        : Array.from(availableRetailerMap.keys()),
    assignedItems,
    unfulfilledItems,
    storeLists,
    assignedTrolleyTotalCents,
    assignedTrolleyRegularTotalCents,
    assignedTrolleySavingsVsRegularCents,
    optimalAvailableSplitCents,
    extraSavingsIfOptimalCents,
    cheapestSingleFullStore,
    savingsVsBestSingleStoreCents,
    singleStoreTotals,
  };
}

// ---------------------------------------------------------------------------
// 6. WhatsApp Shopping List Formatter
// ---------------------------------------------------------------------------

/**
 * Formats a StoreCheckoutPlan into a clean, WhatsApp-friendly store-by-store
 * grocery checklist plus an encoded https://wa.me/?text=... URL.
 */
export function formatStoreListsForWhatsApp(
  plan: Pick<
    StoreCheckoutPlan,
    | "storeLists"
    | "assignedTrolleyTotalCents"
    | "assignedTrolleySavingsVsRegularCents"
  >,
  options: {
    shareUrl?: string;
    basketTitle?: string;
  } = {}
): { text: string; whatsappUrl: string } {
  const storeCount = plan.storeLists.length;
  const headerLabel = options.basketTitle
    ? `🛒 ${options.basketTitle.toUpperCase()} (${storeCount} ${
        storeCount === 1 ? "Store" : "Stores"
      })`
    : `🛒 MY GROCERY LIST (${storeCount} ${
        storeCount === 1 ? "Store" : "Stores"
      })`;

  const lines: string[] = [headerLabel, ""];

  for (const list of plan.storeLists) {
    lines.push(
      `📍 ${list.retailer.name.toUpperCase()} (Subtotal: ${formatZar(
        list.subtotalCents
      )})`
    );
    if (list.requiresLoyaltyCard && list.retailer.loyaltyProgramName) {
      lines.push(`   💳 Swipe ${list.retailer.loyaltyProgramName} card`);
    }

    for (const item of list.items) {
      const promoSuffix = item.isSpecial
        ? ` (${item.promoApplied ? item.promoApplied : "SPECIAL"})`
        : "";
      const packInName = item.name
        .toLowerCase()
        .includes(item.packSize.toLowerCase());
      const displayTitle = packInName
        ? item.name
        : `${item.name} ${item.packSize}`;

      lines.push(
        `• ${item.quantity}x ${displayTitle} [${item.aisleName}] — ${formatZar(
          item.lineTotalCents
        )}${promoSuffix}`
      );
    }

    lines.push("");
  }

  lines.push(`Estimated total: ${formatZar(plan.assignedTrolleyTotalCents)}. Confirm offer terms and availability with the retailer.`);
  if (plan.assignedTrolleySavingsVsRegularCents > 0) {
    lines.push(
      `Saved on specials: ${formatZar(
        plan.assignedTrolleySavingsVsRegularCents
      )}`
    );
  }
  if (options.shareUrl) {
    lines.push(`View list: ${options.shareUrl}`);
  }

  const text = lines.join("\n").trim();
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;

  return { text, whatsappUrl };
}
