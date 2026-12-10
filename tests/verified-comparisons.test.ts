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
