import { describe, expect, it } from "vitest";
import { selectComparisons } from "@/lib/verified-comparisons";

const now = new Date("2026-12-08T12:00:00Z");
describe("verified Gauteng comparisons", () => {
  it("compares two equal quantities with the advertised conditions", () => {
    const [match] = selectComparisons("Gauteng", ["spar", "pick-n-pay"], now, "country fresh");
    expect(match.quantity).toBe(2);
    expect(match.prices.map(p => p.totalCents)).toEqual([12000, 12598]);
    expect(match.prices[1].terms).toContain("Smart Shopper");
    expect(match.prices[0].terms).toContain("Rewards");
  });
  it("requires Gauteng, both selected stores, a matching query and overlapping valid dates", () => {
    expect(selectComparisons("Western Cape", ["spar", "pick-n-pay"], now, "")).toHaveLength(0);
    expect(selectComparisons("Gauteng", ["spar"], now, "")).toHaveLength(0);
    expect(selectComparisons("Gauteng", ["spar", "pick-n-pay"], now, "milk")).toHaveLength(0);
    expect(selectComparisons("Gauteng", ["spar", "pick-n-pay"], new Date("2026-12-13T22:00:00Z"), "")).toHaveLength(0);
  });
});

describe("product catalogue and trolley", () => {
  it("shows single-store prices without treating them as cross-store comparisons", async () => {
    const { selectProducts } = await import("@/lib/verified-comparisons");
    const single = selectProducts("Gauteng", ["pick-n-pay"], now, "butter");
    expect(single).toHaveLength(1);
    expect(single[0].prices).toHaveLength(1);
    expect(selectProducts("Western Cape", ["pick-n-pay"], now, "")).toHaveLength(0);
    expect(selectProducts("Gauteng", ["spar"], now, "butter")).toHaveLength(0);
    expect(selectProducts("Gauteng", ["pick-n-pay"], new Date("2026-12-13T22:00:00Z"), "butter")).toHaveLength(0);
  });
  it("adds the selected store's full advertised quantity, price and conditions to lists", async () => {
    const { comparisonProductId, comparisonToTrolleyLine } = await import("@/lib/comparison-trolley");
    const { buildStoreCheckoutPlan, formatStoreListsForWhatsApp } = await import("@/lib/pricing-engine");
    const item = { productId: comparisonProductId("country-fresh-ice-cream-1-8l", "spar"), quantity: 2, selectedRetailerSlug: "spar" };
    const line = comparisonToTrolleyLine(item, "Gauteng", now);
    const plan = buildStoreCheckoutPlan([line], ["spar"], []);
    expect(plan.assignedTrolleyTotalCents).toBe(24000);
    expect(formatStoreListsForWhatsApp(plan).text).toContain("Any 2 for R120");
    expect(formatStoreListsForWhatsApp(plan).text).toContain("Rewards");
    expect(comparisonToTrolleyLine(item, "Western Cape", now).storePrices).toHaveLength(0);
    expect(comparisonToTrolleyLine(item, "Gauteng", new Date("2026-12-27T22:00:00Z")).storePrices).toHaveLength(0);
    expect(comparisonToTrolleyLine({ ...item, selectedRetailerSlug: "pick-n-pay" }, "Gauteng", now).storePrices).toHaveLength(0);
    expect(buildStoreCheckoutPlan([line], ["pick-n-pay"], []).unfulfilledItems).toHaveLength(1);
  });
});
