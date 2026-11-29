import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  priceAlerts,
  products,
  retailers,
  storePrices,
  users,
} from "@/db/schema";
import { formatZar } from "@/lib/format";
import { inngest, pricesUpdatedEvent } from "@/jobs/client";

export interface TriggeredAlertNotification {
  alertId: string;
  productId: string;
  productName: string;
  retailerName: string;
  effectivePriceCents: number;
  targetPriceCents: number;
  recipientEmail: string | null;
}

export async function runPriceAlertSweep(
  updatedProductIds?: string[]
): Promise<{
  evaluatedCount: number;
  triggered: TriggeredAlertNotification[];
}> {
  const db = await getDb();

  const whereClause =
    updatedProductIds && updatedProductIds.length > 0
      ? and(
          eq(priceAlerts.isActive, true),
          inArray(priceAlerts.productId, updatedProductIds)
        )
      : eq(priceAlerts.isActive, true);

  const activeAlerts = await db.select().from(priceAlerts).where(whereClause);
  if (activeAlerts.length === 0) {
    return { evaluatedCount: 0, triggered: [] };
  }

  const allRetailers = await db.select().from(retailers);
  const retailerMap = new Map(allRetailers.map((r) => [r.id, r]));

  const triggered: TriggeredAlertNotification[] = [];

  for (const alert of activeAlerts) {
    const [prod] = await db
      .select()
      .from(products)
      .where(eq(products.id, alert.productId))
      .limit(1);
    if (!prod) continue;

    const offers = await db
      .select()
      .from(storePrices)
      .where(
        and(
          eq(storePrices.productId, alert.productId),
          eq(storePrices.inStock, true)
        )
      );

    let bestCents = Number.MAX_SAFE_INTEGER;
    let bestRetailerName = "Store";

    for (const offer of offers) {
      const candidateCents =
        offer.loyaltyPriceCents !== null &&
        offer.loyaltyPriceCents < offer.currentPriceCents
          ? offer.loyaltyPriceCents
          : offer.currentPriceCents;
      if (candidateCents < bestCents) {
        bestCents = candidateCents;
        bestRetailerName =
          retailerMap.get(offer.retailerId)?.name ?? "Retailer";
      }
    }

    if (bestCents <= alert.targetPriceCents) {
      let recipientEmail = alert.contactEmail ?? null;
      if (!recipientEmail && alert.userId) {
        const [u] = await db
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, alert.userId))
          .limit(1);
        recipientEmail = u?.email ?? null;
      }

      await db
        .update(priceAlerts)
        .set({ lastTriggeredAt: new Date() })
        .where(eq(priceAlerts.id, alert.id));

      triggered.push({
        alertId: alert.id,
        productId: prod.id,
        productName: prod.canonicalName,
        retailerName: bestRetailerName,
        effectivePriceCents: bestCents,
        targetPriceCents: alert.targetPriceCents,
        recipientEmail,
      });

      // Dispatch email via Resend when configured
      if (recipientEmail && process.env.AUTH_RESEND_KEY) {
        try {
          await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.AUTH_RESEND_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from:
                process.env.AUTH_EMAIL_FROM ?? "specials@mzansicart.co.za",
              to: [recipientEmail],
              subject: `Price Drop Alert: ${prod.canonicalName} is now ${formatZar(bestCents)} at ${bestRetailerName}`,
              text: `Good news! ${prod.canonicalName} (${prod.packSize}) dropped to ${formatZar(bestCents)} at ${bestRetailerName} — beating your target of ${formatZar(alert.targetPriceCents)}.`,
            }),
          });
        } catch {
          // Ignore transient email provider errors during background sweep
        }
      }
    }
  }

  return {
    evaluatedCount: activeAlerts.length,
    triggered,
  };
}

export const checkPriceAlertsJob = inngest.createFunction(
  {
    id: "check-price-alerts",
    name: "Check Price-Drop Alerts & Notify Shoppers",
    retries: 2,
    triggers: pricesUpdatedEvent,
  },
  async ({ event, step }) => {
    return step.run("sweep-matching-alerts", async () =>
      runPriceAlertSweep(event.data.updatedProductIds)
    );
  }
);
