import { and, eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { flyersAndSpecials, storePrices } from "@/db/schema";
import { invalidateCatalogCache } from "@/lib/cache";
import { cron, inngest } from "@/jobs/client";

export async function runExpireSpecialsSweep(): Promise<{
  expiredSpecialsCount: number;
  expiredFlyersCount: number;
}> {
  const db = await getDb();
  const now = new Date();

  const expiredOffers = await db
    .update(storePrices)
    .set({
      isOnSpecial: false,
      currentPriceCents: sql`${storePrices.regularPriceCents}`,
      loyaltyPriceCents: null,
      multiBuyRule: null,
      discountPercent: null,
      specialTag: null,
      lastVerifiedAt: now,
    })
    .where(
      and(
        eq(storePrices.isOnSpecial, true),
        lt(storePrices.validUntil, now)
      )
    )
    .returning({ id: storePrices.id });

  const expiredFlyers = await db
    .update(flyersAndSpecials)
    .set({ status: "expired" })
    .where(
      and(
        eq(flyersAndSpecials.status, "published"),
        lt(flyersAndSpecials.validUntil, now)
      )
    )
    .returning({ id: flyersAndSpecials.id });

  if (expiredOffers.length > 0 || expiredFlyers.length > 0) {
    await invalidateCatalogCache();
  }

  return {
    expiredSpecialsCount: expiredOffers.length,
    expiredFlyersCount: expiredFlyers.length,
  };
}

export const expireSpecialsJob = inngest.createFunction(
  {
    id: "expire-ended-specials",
    name: "Sweep & Revert Expired Weekly Specials",
    triggers: cron("0 2 * * *"),
  },
  async ({ step }) => {
    return step.run("revert-expired-specials", async () =>
      runExpireSpecialsSweep()
    );
  }
);
