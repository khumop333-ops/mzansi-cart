import type { PgliteDatabase } from "drizzle-orm/pglite";
import { count, eq } from "drizzle-orm";
import * as schema from "@/db/schema";
import { AISLE_DEFINITIONS, RETAILER_CATALOG } from "@/lib/constants";
import { SEED_FLYERS, SEED_PRODUCTS } from "@/db/seed-data";

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 *Deterministic pseudo-random helper for consistent 90-day price history waves
 */
function seededJitter(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export async function seedDatabase(
  db: PgliteDatabase<typeof schema>
): Promise<{
  retailersCount: number;
  aislesCount: number;
  productsCount: number;
  pricesCount: number;
  historyCount: number;
}> {
  const existingProducts = await db
    .select({ value: count() })
    .from(schema.products);
  if ((existingProducts[0]?.value ?? 0) >= SEED_PRODUCTS.length) {
    const [rCount] = await db.select({ value: count() }).from(schema.retailers);
    const [aCount] = await db.select({ value: count() }).from(schema.aisles);
    const [pCount] = await db.select({ value: count() }).from(schema.storePrices);
    const [hCount] = await db.select({ value: count() }).from(schema.priceHistory);
    return {
      retailersCount: rCount?.value ?? 0,
      aislesCount: aCount?.value ?? 0,
      productsCount: existingProducts[0]?.value ?? 0,
      pricesCount: pCount?.value ?? 0,
      historyCount: hCount?.value ?? 0,
    };
  }

  const now = new Date();

  // 1. Upsert Retailers
  for (const r of RETAILER_CATALOG) {
    await db
      .insert(schema.retailers)
      .values({
        slug: r.slug,
        name: r.name,
        brandColor: r.brandColor,
        loyaltyProgramName: r.loyaltyProgramName,
        hasLiquorStore: r.hasLiquorStore,
        logoUrl: `/logos/${r.slug}.svg`,
      })
      .onConflictDoNothing({ target: schema.retailers.slug });
  }

  const allRetailers = await db.select().from(schema.retailers);
  const retailerBySlug = new Map(allRetailers.map((r) => [r.slug, r]));

  // 2. Upsert Aisles
  for (const a of AISLE_DEFINITIONS) {
    await db
      .insert(schema.aisles)
      .values({
        slug: a.slug,
        name: a.name,
        iconKey: a.iconKey,
        sortOrder: a.sortOrder,
        isAgeRestricted: a.isAgeRestricted,
      })
      .onConflictDoNothing({ target: schema.aisles.slug });
  }

  const allAisles = await db.select().from(schema.aisles);
  const aisleBySlug = new Map(allAisles.map((a) => [a.slug, a]));

  // 3. Seed Products, Store Prices & 90-Day Price History
  let productsCount = 0;
  let pricesCount = 0;
  const historyBatch: schema.PriceHistoryPoint extends infer _T
    ? (typeof schema.priceHistory.$inferInsert)[]
    : never = [];

  const insertedProductsByBarcode = new Map<string, schema.Product>();

  for (let pIdx = 0; pIdx < SEED_PRODUCTS.length; pIdx++) {
    const entry = SEED_PRODUCTS[pIdx]!;
    const aisle = aisleBySlug.get(entry.aisleSlug);
    if (!aisle) continue;

    const existingProd = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.barcode, entry.barcode))
      .limit(1);

    let productRow: schema.Product;
    if (existingProd[0]) {
      productRow = existingProd[0];
    } else {
      const [created] = await db
        .insert(schema.products)
        .values({
          barcode: entry.barcode,
          canonicalName: entry.canonicalName,
          brand: entry.brand,
          packSize: entry.packSize,
          unitQuantity: entry.unitQuantity,
          unitType: entry.unitType,
          aisleId: aisle.id,
          imageUrl: `illustration:${entry.imageKey}`,
          isCombo: Boolean(entry.isCombo),
        })
        .returning();
      productRow = created!;
      productsCount += 1;
    }

    insertedProductsByBarcode.set(entry.barcode, productRow);

    for (let oIdx = 0; oIdx < entry.offers.length; oIdx++) {
      const offer = entry.offers[oIdx]!;
      const retailer = retailerBySlug.get(offer.retailerSlug);
      if (!retailer) continue;

      const bestUnit =
        offer.loyaltyPriceCents &&
        offer.loyaltyPriceCents < offer.currentPriceCents
          ? offer.loyaltyPriceCents
          : offer.currentPriceCents;

      const computedDiscount =
        offer.regularPriceCents > bestUnit
          ? Math.round(
              ((offer.regularPriceCents - bestUnit) / offer.regularPriceCents) *
                100
            )
          : null;

      const validFrom = addDays(now, -2);
      const validUntil = offer.isOnSpecial
        ? addDays(now, offer.daysRemaining ?? 5)
        : null;

      await db
        .insert(schema.storePrices)
        .values({
          productId: productRow.id,
          retailerId: retailer.id,
          regularPriceCents: offer.regularPriceCents,
          currentPriceCents: offer.currentPriceCents,
          loyaltyPriceCents: offer.loyaltyPriceCents ?? null,
          isOnSpecial: Boolean(offer.isOnSpecial),
          discountPercent: computedDiscount,
          multiBuyRule: offer.multiBuyRule ?? null,
          specialTag: offer.specialTag ?? null,
          validFrom,
          validUntil,
          sourceType: offer.sourceType ?? "api_scrape",
          inStock: offer.inStock ?? true,
          lastVerifiedAt: now,
        })
        .onConflictDoNothing();

      pricesCount += 1;

      // Build 13 weekly points covering the last 90 days
      for (let week = 12; week >= 0; week--) {
        const recordedAt = addDays(now, -week * 7);
        if (week === 0) {
          historyBatch.push({
            productId: productRow.id,
            retailerId: retailer.id,
            recordedPriceCents: bestUnit,
            wasSpecial: Boolean(offer.isOnSpecial),
            wasLoyaltyPrice: Boolean(offer.loyaltyPriceCents),
            recordedAt,
          });
        } else {
          // Every ~4 weeks simulate a past month-end promotion dip
          const wasMonthEndDip = (week + oIdx) % 4 === 0;
          const wave = seededJitter(pIdx * 100 + oIdx * 17 + week);
          const historicalPrice = wasMonthEndDip
            ? Math.round((bestUnit + offer.regularPriceCents) / 2 / 50) * 50 - 1
            : Math.round(
                (offer.regularPriceCents * (0.97 + wave * 0.05)) / 50
              ) *
                50 -
              1;

          historyBatch.push({
            productId: productRow.id,
            retailerId: retailer.id,
            recordedPriceCents: Math.max(bestUnit, historicalPrice),
            wasSpecial: wasMonthEndDip,
            wasLoyaltyPrice: false,
            recordedAt,
          });
        }
      }
    }
  }

  // Batch insert history rows in chunks of 250
  for (let i = 0; i < historyBatch.length; i += 250) {
    const chunk = historyBatch.slice(i, i + 250);
    await db.insert(schema.priceHistory).values(chunk);
  }

  // 4. Seed Weekly Regional Flyers & Specials
  for (const flyer of SEED_FLYERS) {
    const retailer = retailerBySlug.get(flyer.retailerSlug);
    if (!retailer) continue;

    await db.insert(schema.flyersAndSpecials).values({
      retailerId: retailer.id,
      region: flyer.region,
      title: flyer.title,
      pdfOrImageUrl: flyer.pdfOrImageUrl,
      validFrom: addDays(now, -flyer.daysAgoStart),
      validUntil: addDays(now, flyer.daysRemaining),
      status: flyer.status,
    });
  }

  // 5. Seed Demo User + Pre-built Shareable Basket ("month-end-mzansi")
  const [demoUser] = await db
    .insert(schema.users)
    .values({
      name: "Thabo Mokoena",
      email: "thabo@mzansicart.co.za",
      preferredRegion: "Gauteng",
      availableRetailerSlugs: ["shoprite", "boxer"],
      activeLoyaltyCards: ["Xtra Savings", "B-Rewards"],
      role: "admin",
    })
    .onConflictDoNothing({ target: schema.users.email })
    .returning();

  const existingBasket = await db
    .select()
    .from(schema.savedBaskets)
    .where(eq(schema.savedBaskets.shareToken, "month-end-mzansi"))
    .limit(1);

  if (!existingBasket[0]) {
    const [basket] = await db
      .insert(schema.savedBaskets)
      .values({
        userId: demoUser?.id ?? null,
        name: "Month-End Shoprite + Boxer Split Trolley",
        availableRetailerSlugs: ["shoprite", "boxer"],
        shareToken: "month-end-mzansi",
      })
      .returning();

    if (basket) {
      const sampleItems: {
        barcode: string;
        retailerSlug: string | null;
        qty: number;
      }[] = [
        { barcode: "6002000145152", retailerSlug: "shoprite", qty: 1 }, // Beef Stew Bulk Pack
        { barcode: "6001087312202", retailerSlug: "shoprite", qty: 1 }, // Rajah Curry
        { barcode: "6001231001124", retailerSlug: "boxer", qty: 1 }, // Tastic Rice 2kg
        { barcode: "6001117002004", retailerSlug: "boxer", qty: 1 }, // Sunfoil Oil 2L
        { barcode: "6001087351249", retailerSlug: null, qty: 1 }, // Sunlight 2kg (auto cheapest)
      ];

      for (const sItem of sampleItems) {
        const prod = insertedProductsByBarcode.get(sItem.barcode);
        if (!prod) continue;
        await db.insert(schema.basketItems).values({
          basketId: basket.id,
          productId: prod.id,
          selectedRetailerSlug: sItem.retailerSlug,
          quantity: sItem.qty,
        });
      }
    }
  }

  // 6. Seed Pending Crowdsourced & Leaflet OCR Submissions for Admin Queue
  const shopriteRetailer = retailerBySlug.get("shoprite");
  const boxerRetailer = retailerBySlug.get("boxer");
  const sparRetailer = retailerBySlug.get("spar");

  const tasticProd = insertedProductsByBarcode.get("6001231001124");
  const oilProd = insertedProductsByBarcode.get("6001117002004");
  const chickenProd = insertedProductsByBarcode.get("6001428002109");

  if (boxerRetailer && shopriteRetailer && sparRetailer) {
    await db.insert(schema.crowdsourcedSubmissions).values([
      {
        userId: demoUser?.id ?? null,
        retailerId: boxerRetailer.id,
        productId: tasticProd?.id ?? null,
        rawProductName: "Tastic Long Grain Parboiled Rice 2kg",
        packSize: "2kg",
        aisleSlug: "pantry-staples",
        submittedPriceCents: 4699,
        regularPriceCents: 6499,
        isSpecial: true,
        isLoyalty: true,
        submissionSource: "leaflet_ocr",
        proofImageUrl: "/flyers/boxer-ocr-crop-tastic.svg",
        status: "pending",
      },
      {
        userId: demoUser?.id ?? null,
        retailerId: shopriteRetailer.id,
        productId: oilProd?.id ?? null,
        rawProductName: "Sunfoil Pure Sunflower Oil 2L (Pretoria CBD Shelf Tag)",
        packSize: "2L",
        aisleSlug: "cooking-oils",
        submittedPriceCents: 4499,
        regularPriceCents: 6199,
        isSpecial: true,
        isLoyalty: true,
        submissionSource: "shopper",
        proofImageUrl: "/flyers/shoprite-shelf-tag-oil.svg",
        status: "pending",
      },
      {
        userId: null,
        retailerId: sparRetailer.id,
        productId: chickenProd?.id ?? null,
        rawProductName: "Country Fair IQF Chicken Braai Pack 2kg",
        packSize: "2kg",
        aisleSlug: "poultry-meat",
        submittedPriceCents: 8799,
        regularPriceCents: 11999,
        isSpecial: true,
        isLoyalty: false,
        submissionSource: "leaflet_ocr",
        proofImageUrl: "/flyers/spar-ocr-crop-chicken.svg",
        status: "pending",
      },
      {
        userId: null,
        retailerId: boxerRetailer.id,
        productId: null,
        rawProductName: "Iwisa Super Maize Meal 5kg Flash Deal",
        packSize: "5kg",
        aisleSlug: "pantry-staples",
        submittedPriceCents: 5299,
        regularPriceCents: 6999,
        isSpecial: true,
        isLoyalty: false,
        submissionSource: "shopper",
        proofImageUrl: "/flyers/boxer-till-slip-iwisa.svg",
        status: "pending",
      },
    ]);
  }

  return {
    retailersCount: allRetailers.length,
    aislesCount: allAisles.length,
    productsCount,
    pricesCount,
    historyCount: historyBatch.length,
  };
}
