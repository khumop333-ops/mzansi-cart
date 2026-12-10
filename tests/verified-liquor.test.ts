import { describe, expect, it } from "vitest";
import { groupLiquorComparisons, selectLiquorSpecials, verifiedLiquorSpecials } from "@/lib/verified-liquor";
const now = new Date("2026-12-08T12:00:00Z");
describe("Gauteng liquor catalogue", () => {
  it("returns matching brand and size for two selected retailers with card terms", () => {
    const comparisons = groupLiquorComparisons(selectLiquorSpecials("Gauteng", ["shoprite", "pick-n-pay"], now));
    expect(comparisons).toHaveLength(2);
    for (const group of comparisons) {
      expect(new Set(group.map(o => o.retailer)).size).toBe(2);
      expect(new Set(group.map(o => o.title)).size).toBe(1);
      expect(group.every(o => /card|shopper/i.test(o.terms))).toBe(true);
    }
    expect(new Set(verifiedLiquorSpecials.map(o => o.id)).size).toBe(verifiedLiquorSpecials.length);
  });
  it("filters other regions, stores, searches, and expired prices", () => {
    expect(selectLiquorSpecials("Western Cape", ["shoprite", "pick-n-pay"], now)).toHaveLength(0);
    expect(groupLiquorComparisons(selectLiquorSpecials("Gauteng", ["shoprite"], now))).toHaveLength(0);
    expect(selectLiquorSpecials("Gauteng", ["shoprite"], now, "tanqueray")).toHaveLength(1);
    expect(selectLiquorSpecials("Gauteng", ["shoprite", "pick-n-pay"], new Date("2026-12-13T22:00:00Z"))).toHaveLength(0);
  });
});
