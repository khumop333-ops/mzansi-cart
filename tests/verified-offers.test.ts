import { describe, expect, it } from "vitest";
import { isOfferActive, selectVerified, verifiedCatalogues, verifiedOffers } from "@/lib/verified-offers";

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
    expect(selectVerified(verifiedOffers, "Gauteng", ["pick-n-pay"], now).map(x => x.id)).toEqual(["pnp-breakfast-2026"]);
    expect(selectVerified(verifiedOffers, "Gauteng", ["woolworths"], now).map(x => x.id)).toEqual(["woolworths-easy-wok-gp-2026", "woolworths-bulk-wok-gp-2026"]);
    expect(selectVerified(verifiedOffers, "Gauteng", ["game"], new Date("2027-02-01T00:00:00Z"))).toHaveLength(0);
    expect(selectVerified(verifiedOffers, "Western Cape", ["woolworths"], now).map(x => x.id)).toEqual(["woolworths-wok-2026"]);
    expect(selectVerified(verifiedCatalogues, "Gauteng", ["boxer"], now)).toHaveLength(1);
    expect(selectVerified(verifiedCatalogues, "Gauteng", ["boxer"], new Date("2026-12-14T00:00:00Z"))).toHaveLength(0);
  });
});
