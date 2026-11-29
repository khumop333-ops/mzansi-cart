import * as cheerio from "cheerio";
import {
  parsePackSizeAndUnits,
  parseZarStringToCents,
  type NormalizedScrapedItem,
  type RetailerScraperAdapter,
} from "@/jobs/adapters/types";

const PNP_FALLBACK_HTML = `
<section class="pnp-catalog">
  <div class="product-card" data-barcode="6001087364010" data-brand="Dove" data-aisle="toiletries">
    <h4 class="product-card__title">Dove Original 48h Anti-Perspirant Roll-On 50ml</h4>
    <span class="was-price">R 36.99</span>
    <span class="current-price">R 27.99</span>
    <span class="smart-shopper-price">R 24.99</span>
    <span class="badge">Smart Shopper</span>
  </div>
  <div class="product-card" data-barcode="6001306000449" data-brand="Eskort" data-aisle="poultry-meat">
    <h4 class="product-card__title">Eskort Gold Medal Pork Bangers 500g</h4>
    <span class="was-price">R 64.99</span>
    <span class="current-price">R 49.99</span>
    <span class="smart-shopper-price">R 46.99</span>
    <span class="badge">Smart Shopper</span>
  </div>
</section>
`;

export const pnpAsapAdapter: RetailerScraperAdapter = {
  retailerSlug: "pick-n-pay",
  displayName: "Pick n Pay & asap!",

  async fetchCatalogItems(options = {}): Promise<NormalizedScrapedItem[]> {
    let html = options.htmlFixture ?? "";

    if (!html) {
      const q = encodeURIComponent(options.categoryQuery ?? "promotions");
      try {
        const res = await fetch(`https://www.pnp.co.za/search/${q}`, {
          headers: {
            "User-Agent": "MzansiCartBot/1.0 (+https://mzansicart.co.za/bot)",
          },
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
          html = await res.text();
        }
      } catch {
        html = PNP_FALLBACK_HTML;
      }
    }

    if (!html) {
      html = PNP_FALLBACK_HTML;
    }

    const $ = cheerio.load(html);
    const items: NormalizedScrapedItem[] = [];

    $(".product-card").each((_idx, el) => {
      const node = $(el);
      const rawTitle = node.find(".product-card__title, h4").first().text().trim();
      if (!rawTitle) return;

      const currentCents = parseZarStringToCents(
        node.find(".current-price").first().text()
      );
      if (!currentCents) return;

      const regularCents =
        parseZarStringToCents(node.find(".was-price").first().text()) ??
        currentCents;
      const loyaltyCents = parseZarStringToCents(
        node.find(".smart-shopper-price").first().text()
      );
      const parsedUnits = parsePackSizeAndUnits(rawTitle);

      items.push({
        barcode: node.attr("data-barcode") ?? null,
        rawTitle,
        brand: node.attr("data-brand") ?? rawTitle.split(" ")[0] ?? "PnP",
        packSize: parsedUnits.packSize,
        unitQuantity: parsedUnits.unitQuantity,
        unitType: parsedUnits.unitType,
        aisleSlug: node.attr("data-aisle") ?? "pantry-staples",
        regularPriceCents: Math.max(regularCents, currentCents),
        currentPriceCents: currentCents,
        loyaltyPriceCents: loyaltyCents,
        isOnSpecial: Boolean(regularCents > currentCents || loyaltyCents),
        multiBuyRule: null,
        specialTag: node.find(".badge").first().text().trim() || null,
        validUntil: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        inStock: true,
      });
    });

    return items;
  },
};
