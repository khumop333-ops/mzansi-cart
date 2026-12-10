import { describe, expect, it } from "vitest";
import {
  buildStoreCheckoutPlan,
  calculateUnitPrice,
  filterAvailableStores,
  formatStoreListsForWhatsApp,
  getEffectivePrice,
  rankSpecialDeals,
  type ProductSummaryInput,
  type RetailerInfo,
  type StorePriceInput,
} from "@/lib/pricing-engine";

const shoprite: RetailerInfo = {
  id: 1,
  slug: "shoprite",
  name: "Shoprite",
  brandColor: "#E1251B",
  loyaltyProgramName: "Xtra Savings",
};

const boxer: RetailerInfo = {
  id: 2,
  slug: "boxer",
  name: "Boxer",
  brandColor: "#D9232E",
  loyaltyProgramName: "B-Rewards",
};

const woolworths: RetailerInfo = {
  id: 3,
  slug: "woolworths",
  name: "Woolworths",
  brandColor: "#1F2937",
  loyaltyProgramName: "WRewards",
};

const checkers: RetailerInfo = {
  id: 4,
  slug: "checkers",
  name: "Checkers",
  brandColor: "#00857A",
  loyaltyProgramName: "Xtra Savings",
};

const riceProduct: ProductSummaryInput = {
  id: "prod-rice",
  barcode: "6001234567890",
  canonicalName: "Tastic Rice 2kg",
  brand: "Tastic",
  packSize: "2kg",
  unitQuantity: 2000,
  unitType: "g",
  aisleId: 6,
  aisleSlug: "pantry-staples",
  aisleName: "Rice & Pantry",
  imageUrl: "/images/rice.svg",
  isCombo: false,
};

const beefProduct: ProductSummaryInput = {
  id: "prod-beef",
  barcode: "6009876543210",
  canonicalName: "Beef Stew Bulk Pack",
  brand: "Butchery",
  packSize: "1.5kg",
  unitQuantity: 1500,
  unitType: "g",
  aisleId: 4,
  aisleSlug: "poultry-meat",
  aisleName: "Poultry & Meat",
  imageUrl: "/images/beef.svg",
  isCombo: false,
};

describe("MzansiCart Pricing Engine", () => {
  it("filters prices strictly to the user's available stores", () => {
    const prices: StorePriceInput[] = [
      {
        productId: riceProduct.id,
        retailerId: shoprite.id,
        retailer: shoprite,
        regularPriceCents: 6499,
        currentPriceCents: 5499,
        loyaltyPriceCents: null,
        isOnSpecial: true,
        discountPercent: 15,
        multiBuyRule: null,
        specialTag: "On Special",
        inStock: true,
      },
      {
        productId: riceProduct.id,
        retailerId: boxer.id,
        retailer: boxer,
        regularPriceCents: 6299,
        currentPriceCents: 4800,
        loyaltyPriceCents: null,
        isOnSpecial: true,
        discountPercent: 24,
        multiBuyRule: null,
        specialTag: "Month-End Deal",
        inStock: true,
      },
      {
        productId: riceProduct.id,
        retailerId: woolworths.id,
        retailer: woolworths,
        regularPriceCents: 6999,
        currentPriceCents: 6999,
        loyaltyPriceCents: null,
        isOnSpecial: false,
        discountPercent: null,
        multiBuyRule: null,
        specialTag: null,
        inStock: true,
      },
    ];

    const filtered = filterAvailableStores(prices, ["shoprite", "boxer"]);
    expect(filtered.map((p) => p.retailer.slug)).toEqual([
      "shoprite",
      "boxer",
    ]);

    // Empty availableRetailerSlugs means all stores are treated as available
    const unfiltered = filterAvailableStores(prices, []);
    expect(unfiltered).toHaveLength(3);
  });

  it("resolves loyalty prices and multi-buy rules accurately", () => {
    const storePrice: StorePriceInput = {
      productId: "prod-soap",
      retailerId: shoprite.id,
      retailer: shoprite,
      regularPriceCents: 3299,
      currentPriceCents: 2999,
      loyaltyPriceCents: 2699,
      isOnSpecial: true,
      discountPercent: 18,
      multiBuyRule: { qty: 2, totalCents: 5000 },
      specialTag: "2 for R50",
      inStock: true,
    };

    // Qty 1 without Xtra Savings card -> R 29.99
    const noCardSingle = getEffectivePrice(storePrice, 1, []);
    expect(noCardSingle.totalCents).toBe(2999);
    expect(noCardSingle.usedLoyaltyCard).toBe(false);

    // Qty 1 WITH Xtra Savings card -> R 26.99
    const cardSingle = getEffectivePrice(storePrice, 1, ["Xtra Savings"]);
    expect(cardSingle.totalCents).toBe(2699);
    expect(cardSingle.usedLoyaltyCard).toBe(true);

    // Qty 3 WITH Xtra Savings card -> 1 batch of 2 (R 50.00) + 1 remainder at loyalty (R 26.99) = R 76.99
    const cardTriple = getEffectivePrice(storePrice, 3, ["Xtra Savings"]);
    expect(cardTriple.totalCents).toBe(7699);
    expect(cardTriple.usedMultiBuy).toBe(true);
    expect(cardTriple.savingsVsRegularCents).toBe(3299 * 3 - 7699);
  });

  it("calculates normalized unit prices per 100g, 100ml, and item", () => {
    const riceUnit = calculateUnitPrice(4800, 2000, "g");
    expect(riceUnit.normalizedCents).toBe(240);
    expect(riceUnit.basisLabel).toBe("100g");
    expect(riceUnit.formatted).toBe("R 2.40 / 100g");

    const oilUnit = calculateUnitPrice(4400, 2000, "ml");
    expect(oilUnit.normalizedCents).toBe(220);
    expect(oilUnit.formatted).toBe("R 2.20 / 100ml");

    const nappiesUnit = calculateUnitPrice(23999, 66, "ea");
    expect(nappiesUnit.normalizedCents).toBe(364);
    expect(nappiesUnit.basisLabel).toBe("item");
  });

  it("ranks active specials ahead of regular-price items across available stores", () => {
    const ranked = rankSpecialDeals(
      [
        {
          product: beefProduct,
          storePrices: [
            {
              productId: beefProduct.id,
              retailerId: shoprite.id,
              retailer: shoprite,
              regularPriceCents: 15999,
              currentPriceCents: 15999,
              loyaltyPriceCents: null,
              isOnSpecial: false,
              discountPercent: null,
              multiBuyRule: null,
              specialTag: null,
              inStock: true,
            },
            // Checkers has a special, but Checkers is NOT in availableRetailerSlugs!
            {
              productId: beefProduct.id,
              retailerId: checkers.id,
              retailer: checkers,
              regularPriceCents: 15999,
              currentPriceCents: 11999,
              loyaltyPriceCents: null,
              isOnSpecial: true,
              discountPercent: 25,
              multiBuyRule: null,
              specialTag: "Weekend Special",
              inStock: true,
            },
          ],
        },
        {
          product: riceProduct,
          storePrices: [
            {
              productId: riceProduct.id,
              retailerId: boxer.id,
              retailer: boxer,
              regularPriceCents: 6299,
              currentPriceCents: 4800,
              loyaltyPriceCents: null,
              isOnSpecial: true,
              discountPercent: 24,
              multiBuyRule: null,
              specialTag: "Month-End Deal",
              inStock: true,
            },
          ],
        },
      ],
      {
        availableRetailerSlugs: ["shoprite", "boxer"],
        sort: "specials_first",
      }
    );

    expect(ranked).toHaveLength(2);
    expect(ranked[0]?.product.id).toBe(riceProduct.id);
    expect(ranked[0]?.hasActiveSpecial).toBe(true);
    expect(ranked[1]?.product.id).toBe(beefProduct.id);
    expect(ranked[1]?.hasActiveSpecial).toBe(false);
  });

  it("builds grouped store checkout lists and formats WhatsApp output cleanly", () => {
    const plan = buildStoreCheckoutPlan(
      [
        {
          product: beefProduct,
          quantity: 1,
          selectedRetailerSlug: "shoprite",
          storePrices: [
            {
              productId: beefProduct.id,
              retailerId: shoprite.id,
              retailer: shoprite,
              regularPriceCents: 16900,
              currentPriceCents: 13900,
              loyaltyPriceCents: null,
              isOnSpecial: true,
              discountPercent: 18,
              multiBuyRule: null,
              specialTag: "Butcher Special",
              inStock: true,
            },
            {
              productId: beefProduct.id,
              retailerId: boxer.id,
              retailer: boxer,
              regularPriceCents: 16500,
              currentPriceCents: 14900,
              loyaltyPriceCents: null,
              isOnSpecial: false,
              discountPercent: null,
              multiBuyRule: null,
              specialTag: null,
              inStock: true,
            },
            {
              productId: beefProduct.id,
              retailerId: checkers.id,
              retailer: checkers,
              regularPriceCents: 16900,
              currentPriceCents: 12500,
              loyaltyPriceCents: null,
              isOnSpecial: true,
              discountPercent: 26,
              multiBuyRule: null,
              specialTag: "Sixty60 Flash",
              inStock: true,
            },
          ],
        },
        {
          product: riceProduct,
          quantity: 1,
          selectedRetailerSlug: null, // auto-select cheapest among Shoprite & Boxer -> Boxer (R 48.00)
          storePrices: [
            {
              productId: riceProduct.id,
              retailerId: shoprite.id,
              retailer: shoprite,
              regularPriceCents: 6499,
              currentPriceCents: 5499,
              loyaltyPriceCents: null,
              isOnSpecial: true,
              discountPercent: 15,
              multiBuyRule: null,
              specialTag: "On Special",
              inStock: true,
            },
            {
              productId: riceProduct.id,
              retailerId: boxer.id,
              retailer: boxer,
              regularPriceCents: 6299,
              currentPriceCents: 4800,
              loyaltyPriceCents: null,
              isOnSpecial: true,
              discountPercent: 24,
              multiBuyRule: null,
              specialTag: "On Special",
              inStock: true,
            },
          ],
        },
      ],
      ["shoprite", "boxer"],
      ["Xtra Savings", "B-Rewards"]
    );

    // Checkers is excluded because only Shoprite & Boxer are available
    expect(plan.storeLists).toHaveLength(2);
    expect(plan.assignedTrolleyTotalCents).toBe(13900 + 4800);
    expect(plan.singleStoreTotals.map((s) => s.retailer.slug).sort()).toEqual([
      "boxer",
      "shoprite",
    ]);

    const { text, whatsappUrl } = formatStoreListsForWhatsApp(plan);
    expect(text).toContain("🛒 MY GROCERY LIST (2 Stores)");
    expect(text).toContain("📍 SHOPRITE (Subtotal: R 139.00)");
    expect(text).toContain("📍 BOXER (Subtotal: R 48.00)");
    expect(text).toContain("Estimated total: R 187.00");
    expect(whatsappUrl.startsWith("https://wa.me/?text=")).toBe(true);
  });
});
