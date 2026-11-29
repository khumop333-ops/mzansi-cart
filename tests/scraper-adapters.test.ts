import { describe, expect, it } from "vitest";
import {
  computeTrigramSimilarity,
  matchCanonicalProduct,
  parsePackSizeAndUnits,
  parseZarStringToCents,
} from "@/jobs/adapters/types";
import { checkersSixty60Adapter } from "@/jobs/adapters/checkers-sixty60";

describe("Scraper Unit Normalizer & Trigram SKU Matcher", () => {
  it("normalizes single and multipack South African pack sizes accurately", () => {
    expect(parsePackSizeAndUnits("Tastic Parboiled Rice 2kg")).toEqual({
      packSize: "2kg",
      unitQuantity: 2000,
      unitType: "g",
    });

    expect(parsePackSizeAndUnits("Sunfoil Sunflower Oil 2L")).toEqual({
      packSize: "2L",
      unitQuantity: 2000,
      unitType: "ml",
    });

    expect(parsePackSizeAndUnits("Castle Lite Case 24x330ml")).toEqual({
      packSize: "24x330ml",
      unitQuantity: 7920,
      unitType: "ml",
    });

    expect(parsePackSizeAndUnits("Huggies Gold Nappies 66 pack")).toEqual({
      packSize: "66 pack",
      unitQuantity: 66,
      unitType: "ea",
    });
  });

  it("parses ZAR price strings with spaces or commas into integer cents", () => {
    expect(parseZarStringToCents("R 129.99")).toBe(12999);
    expect(parseZarStringToCents("R48,00")).toBe(4800);
    expect(parseZarStringToCents("R 59")).toBe(5900);
  });

  it("matches canonical products by EAN-13 barcode and pg_trgm similarity", () => {
    const catalog = [
      {
        id: "sku-tastic-2kg",
        barcode: "6001231001124",
        canonicalName: "Tastic Long Grain Parboiled Rice",
        unitQuantity: "2000",
        unitType: "g" as const,
      },
      {
        id: "sku-oil-2l",
        barcode: "6001117002004",
        canonicalName: "Sunfoil Pure Sunflower Cooking Oil",
        unitQuantity: "2000",
        unitType: "ml" as const,
      },
    ];

    const byBarcode = matchCanonicalProduct(
      {
        barcode: "6001231001124",
        rawTitle: "Tastic 2kg",
        unitQuantity: 2000,
        unitType: "g",
      },
      catalog
    );
    expect(byBarcode?.matchMethod).toBe("barcode");
    expect(byBarcode?.matched.id).toBe("sku-tastic-2kg");

    const byTrigram = matchCanonicalProduct(
      {
        barcode: null,
        rawTitle: "Sunfoil Pure Sunflower Cooking Oil 2L",
        unitQuantity: 2000,
        unitType: "ml",
      },
      catalog
    );
    expect(byTrigram?.matchMethod).toBe("trigram");
    expect(byTrigram?.matched.id).toBe("sku-oil-2l");
    expect(
      computeTrigramSimilarity(
        "Sunfoil Pure Sunflower Cooking Oil",
        "Sunfoil Pure Sunflower Oil"
      )
    ).toBeGreaterThan(0.5);
  });

  it("parses Checkers Sixty60 HTML fixture into normalized catalog items", async () => {
    const items = await checkersSixty60Adapter.fetchCatalogItems({
      htmlFixture: `
        <div class="product-grid">
          <article class="item-product" data-ean="6001231001124" data-aisle="pantry-staples" data-brand="Tastic">
            <h3 class="item-product__name">Tastic Long Grain Parboiled Rice 2kg</h3>
            <span class="price-before">R 66.99</span>
            <span class="price-current">R 54.99</span>
            <span class="price-xtra">R 49.99</span>
            <span class="promo-badge">Xtra Savings</span>
          </article>
        </div>
      `,
    });

    expect(items).toHaveLength(1);
    expect(items[0]?.regularPriceCents).toBe(6699);
    expect(items[0]?.currentPriceCents).toBe(5499);
    expect(items[0]?.loyaltyPriceCents).toBe(4999);
    expect(items[0]?.unitQuantity).toBe(2000);
  });
});
