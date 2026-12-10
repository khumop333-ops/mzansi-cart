import { describe, expect, it } from "vitest";
import { filterCatalogueOffers, isOfferActive, selectVerified, verifiedCatalogues, verifiedOffers } from "@/lib/verified-offers";

describe("sourced offer highlights", () => {
  it("uses inclusive South African calendar dates", () => {
    const item = { start: "2026-12-07", end: "2026-12-13" };
    expect(isOfferActive(item, new Date("2026-12-06T21:59:59.999Z"))).toBe(false);
    expect(isOfferActive(item, new Date("2026-12-06T22:00:00Z"))).toBe(true);
    expect(isOfferActive(item, new Date("2026-12-13T21:59:59.999Z"))).toBe(true);
    expect(isOfferActive(item, new Date("2026-12-13T22:00:00Z"))).toBe(false);
  });
  it("respects selected regions and stores", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    expect(selectVerified(verifiedOffers, "Gauteng", ["pick-n-pay"], now).map(x => x.id)).toEqual(expect.arrayContaining(["pnp-breakfast-2026", "pnp-weekly-veg-basket-2026", "pnp-festive-maggi-2026"]));
    expect(selectVerified(verifiedOffers, "Gauteng", ["woolworths"], now).map(x => x.id)).toEqual(expect.arrayContaining(["woolworths-easy-wok-gp-2026", "woolworths-bulk-wok-gp-2026"]));
    expect(selectVerified(verifiedOffers, "Gauteng", ["game"], new Date("2027-02-01T00:00:00Z"))).toHaveLength(0);
    for (const region of ["Western Cape", "Eastern Cape"] as const) {
      expect(selectVerified(verifiedOffers, region, ["woolworths", "game", "pick-n-pay"], now)).toHaveLength(0);
      expect(selectVerified(verifiedCatalogues, region, ["woolworths", "game", "pick-n-pay"], now)).toHaveLength(0);
    }
    expect(selectVerified(verifiedCatalogues, "Gauteng", ["boxer"], now)).toHaveLength(1);
    expect(selectVerified(verifiedCatalogues, "Gauteng", ["boxer"], new Date("2026-12-14T00:00:00Z"))).toHaveLength(0);
  });
  it("filters combos by retailer and all search terms after region and date scoping", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    const active = selectVerified(verifiedOffers, "Gauteng", ["woolworths", "pick-n-pay"], now);
    expect(filterCatalogueOffers(active, "pasta 500g", "woolworths").map(o => o.id)).toEqual(["woolworths-everyday-pasta-gp-2026"]);
    expect(filterCatalogueOffers(active, "woolworths R49.99", "all").map(o => o.id)).toEqual(["woolworths-wlab-cleaner-gp-2026"]);
    expect(filterCatalogueOffers(active, "pasta 500g", "pick-n-pay")).toHaveLength(0);
    expect(selectVerified(verifiedOffers, "Gauteng", ["woolworths"], new Date("2026-12-20T22:00:00Z"))).toHaveLength(0);
  });
  it("keeps catalogue entries uniquely identified and restricted to their cited regions", () => {
    expect(new Set(verifiedOffers.map(o => o.id)).size).toBe(verifiedOffers.length);
    const gp = verifiedOffers.find(o => o.id === "woolworths-everyday-pasta-gp-2026")!;
    expect(gp.regions).toEqual(["Gauteng"]);
    expect(gp.source).toContain("TDD%20GP.pdf");
    expect(verifiedOffers.every(o => o.regions.length === 1 && o.regions[0] === "Gauteng")).toBe(true);
    expect(verifiedCatalogues.every(o => o.regions.length === 1 && o.regions[0] === "Gauteng")).toBe(true);
  });
});
