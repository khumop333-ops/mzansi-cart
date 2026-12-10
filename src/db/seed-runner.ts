import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "@/db/schema";
import { AISLE_DEFINITIONS, RETAILER_CATALOG } from "@/lib/constants";

// Reference data only. Never seed prices, history, customers, submissions or baskets.
export async function seedDatabase(db: PgliteDatabase<typeof schema>) {
  for (const r of RETAILER_CATALOG) {
    await db.insert(schema.retailers).values({ slug: r.slug, name: r.name, brandColor: r.brandColor, loyaltyProgramName: r.loyaltyProgramName, hasLiquorStore: r.hasLiquorStore, logoUrl: `/logos/${r.slug}.svg` }).onConflictDoNothing({ target: schema.retailers.slug });
  }
  for (const a of AISLE_DEFINITIONS) {
    await db.insert(schema.aisles).values({ slug: a.slug, name: a.name, iconKey: a.iconKey, sortOrder: a.sortOrder, isAgeRestricted: a.isAgeRestricted }).onConflictDoNothing({ target: schema.aisles.slug });
  }
  return { retailersCount: RETAILER_CATALOG.length, aislesCount: AISLE_DEFINITIONS.length, productsCount: 0, pricesCount: 0, historyCount: 0 };
}
