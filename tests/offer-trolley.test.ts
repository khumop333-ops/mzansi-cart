import { describe, expect, it } from "vitest";
import { offerToTrolleyLine, offerProductId } from "@/lib/offer-trolley";
import { buildStoreCheckoutPlan, formatStoreListsForWhatsApp } from "@/lib/pricing-engine";
import { verifiedOffers } from "@/lib/verified-offers";

const now = new Date("2026-12-09T12:00:00Z");
describe("dated combo trolley", () => {
  it("prices whole bundles, groups them by store and keeps terms in the shared list", () => {
    const line = offerToTrolleyLine({ productId: offerProductId("pnp-breakfast-2026"), quantity: 2, selectedRetailerSlug: "pick-n-pay" }, "Gauteng", now);
    const plan = buildStoreCheckoutPlan([line], ["pick-n-pay"], []);
    expect(plan.assignedTrolleyTotalCents).toBe(9998);
    expect(plan.storeLists[0].items[0].quantity).toBe(2);
    expect(plan.storeLists[0].items[0].name).toContain("eggs");
    expect(formatStoreListsForWhatsApp(plan).text).toContain("Smart Shopper online offer");
  });
  it("excludes expired, wrong-region, unknown and unselected-store offers", () => {
    const item = { productId: offerProductId("woolworths-easy-wok-gp-2026"), quantity: 1 };
    for (const line of [offerToTrolleyLine(item, "Gauteng", new Date("2026-12-20T22:00:00Z")), offerToTrolleyLine(item, "Western Cape", now), offerToTrolleyLine({ productId: "legacy-id", quantity: 1 }, "Gauteng", now)]) {
      const plan = buildStoreCheckoutPlan([line], ["woolworths"], []);
      expect(plan.assignedTrolleyTotalCents).toBe(0);
      expect(plan.unfulfilledItems).toHaveLength(1);
    }
    expect(buildStoreCheckoutPlan([offerToTrolleyLine(item, "Gauteng", now)], ["spar"], []).unfulfilledItems).toHaveLength(1);
  });
  it("every offer has a positive bundle price matching its display", () => {
    for (const offer of verifiedOffers) {
      expect(offer.priceCents).toBeGreaterThan(0);
      const amount = Number(offer.price.match(/R([\d.]+)/)?.[1]);
      expect(Math.round(amount * 100)).toBe(offer.priceCents);
    }
  });
});

describe("checkout boundary", () => {
  it("preserves unavailable entries in shared text and never treats no stores as all stores", async () => {
    const { vi } = await import("vitest");
    vi.useFakeTimers();
    vi.setSystemTime(now);
    try {
      const { computeTrolleyCheckout } = await import("@/lib/catalog-queries");
      const items = [{ productId: offerProductId("pnp-breakfast-2026"), quantity: 1 }, { productId: "old-id", quantity: 1 }];
      const result = await computeTrolleyCheckout({ items, region: "Gauteng", availableRetailerSlugs: ["pick-n-pay"], activeLoyaltyCards: [] });
      expect(result.plan.assignedTrolleyTotalCents).toBe(4999);
      expect(result.whatsappText).toContain("Unavailable or expired (not included in total)");
      expect(decodeURIComponent(result.whatsappUrl)).toContain("Unavailable item from an older catalogue");
      const none = await computeTrolleyCheckout({ items, region: "Gauteng", availableRetailerSlugs: [], activeLoyaltyCards: [] });
      expect(none.plan.assignedTrolleyTotalCents).toBe(0);
      expect(none.plan.unfulfilledItems).toHaveLength(2);
      const wrongRegion = await computeTrolleyCheckout({ items, region: "Western Cape", availableRetailerSlugs: ["pick-n-pay"], activeLoyaltyCards: [] });
      expect(wrongRegion.plan.assignedTrolleyTotalCents).toBe(0);
    } finally { vi.useRealTimers(); }
  });
});
