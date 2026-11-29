import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  aisles,
  priceHistory,
  products,
  retailers,
  storePrices,
} from "@/db/schema";
import { invalidateCatalogCache } from "@/lib/cache";
import {
  catalogScrapeRequested,
  cron,
  inngest,
  pricesUpdatedEvent,
} from "@/jobs/client";
import {
  matchCanonicalProduct,
  type RetailerScraperAdapter,
} from "@/jobs/adapters/types";
import { checkersSixty60Adapter } from "@/jobs/adapters/checkers-sixty60";
import { pnpAsapAdapter } from "@/jobs/adapters/pnp-asap";
import { woolworthsAdapter } from "@/jobs/adapters/woolworths";
import { makroAdapter } from "@/jobs/adapters/makro";

const ADAPTER_REGISTRY: Record<string, RetailerScraperAdapter> = {
  checkers: checkersSixty60Adapter,
  "pick-n-pay": pnpAsapAdapter,
  woolworths: woolworthsAdapter,
  makro: makroAdapter,
};

export async function runRetailerCatalogIngestion(
  retailerSlug: string,
  categoryQuery?: string
): Promise<{
  retailerSlug: string;
  scrapedCount: number;
  matchedExistingCount: number;
  createdProductsCount: number;
  updatedProductIds: string[];
}> {
  const adapter = ADAPTER_REGISTRY[retailerSlug];
  if (!adapter) {
    throw new Error(`Unsupported scraper adapter for retailer: ${retailerSlug}`);
  }

  const db = await getDb();
  const [retailerRow] = await db
    .select()
    .from(retailers)
    .where(eq(retailers.slug, retailerSlug))
    .limit(1);

  if (!retailerRow) {
    throw new Error(`Retailer '${retailerSlug}' not found in database`);
  }

  const scrapedItems = await adapter.fetchCatalogItems({ categoryQuery });
  const existingCatalog = await db.select().from(products);
  const allAisles = await db.select().from(aisles);
  const aisleBySlug = new Map(allAisles.map((a) => [a.slug, a]));
  const fallbackAisle = aisleBySlug.get("pantry-staples") ?? allAisles[0]!;

  let matchedExistingCount = 0;
  let createdProductsCount = 0;
  const updatedProductIds: string[] = [];

  for (const item of scrapedItems) {
    const match = matchCanonicalProduct(item, existingCatalog);
    let targetProductId: string;

    if (match) {
      targetProductId = match.matched.id;
      matchedExistingCount += 1;
    } else {
      const targetAisle = aisleBySlug.get(item.aisleSlug) ?? fallbackAisle;
      const [created] = await db
        .insert(products)
        .values({
          barcode:
            item.barcode ??
            `600999${Math.floor(1000000 + Math.random() * 8999999)}`,
          canonicalName: item.rawTitle,
          brand: item.brand,
          packSize: item.packSize,
          unitQuantity: String(item.unitQuantity),
          unitType: item.unitType,
          aisleId: targetAisle.id,
          imageUrl: item.imageUrl ?? "illustration:pantry-tastic",
          isCombo: false,
        })
        .returning();
      targetProductId = created!.id;
      existingCatalog.push(created!);
      createdProductsCount += 1;
    }

    const bestUnit =
      item.loyaltyPriceCents && item.loyaltyPriceCents < item.currentPriceCents
        ? item.loyaltyPriceCents
        : item.currentPriceCents;
    const discountPercent =
      item.regularPriceCents > bestUnit
        ? Math.round(
            ((item.regularPriceCents - bestUnit) / item.regularPriceCents) * 100
          )
        : null;

    await db
      .insert(storePrices)
      .values({
        productId: targetProductId,
        retailerId: retailerRow.id,
        regularPriceCents: item.regularPriceCents,
        currentPriceCents: item.currentPriceCents,
        loyaltyPriceCents: item.loyaltyPriceCents,
        isOnSpecial: item.isOnSpecial,
        discountPercent,
        multiBuyRule: item.multiBuyRule,
        specialTag: item.specialTag,
        validFrom: new Date(),
        validUntil: item.validUntil ?? null,
        sourceType: "api_scrape",
        inStock: item.inStock,
        lastVerifiedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [storePrices.productId, storePrices.retailerId],
        set: {
          regularPriceCents: item.regularPriceCents,
          currentPriceCents: item.currentPriceCents,
          loyaltyPriceCents: item.loyaltyPriceCents,
          isOnSpecial: item.isOnSpecial,
          discountPercent,
          multiBuyRule: item.multiBuyRule,
          specialTag: item.specialTag,
          validUntil: item.validUntil ?? null,
          sourceType: "api_scrape",
          inStock: item.inStock,
          lastVerifiedAt: new Date(),
        },
      });

    await db.insert(priceHistory).values({
      productId: targetProductId,
      retailerId: retailerRow.id,
      recordedPriceCents: bestUnit,
      wasSpecial: item.isOnSpecial,
      wasLoyaltyPrice: Boolean(item.loyaltyPriceCents),
      recordedAt: new Date(),
    });

    updatedProductIds.push(targetProductId);
  }

  await invalidateCatalogCache();

  return {
    retailerSlug,
    scrapedCount: scrapedItems.length,
    matchedExistingCount,
    createdProductsCount,
    updatedProductIds,
  };
}

export const ingestRetailerCatalogJob = inngest.createFunction(
  {
    id: "ingest-retailer-catalog",
    name: "Ingest Retailer Web Catalog & Specials",
    retries: 2,
    triggers: [catalogScrapeRequested, cron("0 */6 * * *")],
  },
  async ({ event, step }) => {
    const requestedSlug =
      catalogScrapeRequested.is(event) && event.data?.retailerSlug
        ? event.data.retailerSlug
        : null;
    const slugs: string[] = requestedSlug
      ? [requestedSlug]
      : ["checkers", "pick-n-pay", "woolworths", "makro"];

    const summary = [];
    for (const slug of slugs) {
      const result = await step.run(`scrape-${slug}`, async () =>
        runRetailerCatalogIngestion(slug)
      );
      summary.push(result);

      if (result.updatedProductIds.length > 0) {
        await step.sendEvent(
          `emit-price-updates-${slug}`,
          pricesUpdatedEvent.create({
            retailerSlug: slug,
            updatedProductIds: result.updatedProductIds,
          })
        );
      }
    }

    return { ingested: summary };
  }
);
