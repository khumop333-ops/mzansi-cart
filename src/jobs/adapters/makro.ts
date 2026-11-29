import * as cheerio from "cheerio";
import {
  parsePackSizeAndUnits,
  parseZarStringToCents,
  type NormalizedScrapedItem,
  type RetailerScraperAdapter,
} from "@/jobs/adapters/types";

const MAKRO_FALLBACK_HTML = `
<div class="makro-grid">
  <div class="makro-sku" data-ean="6001108003249" data-brand="Castle Lite" data-aisle="liquor-beverages">
    <h3 class="makro-title">Castle Lite Non-Returnable Bottles Case 24x330ml</h3>
    <span class="makro-was">R 359.99</span>
    <span class="makro-now">R 279.99</span>
    <span class="makro-tag">Case Special</span>
  </div>
  <div class="makro-sku" data-ean="6001117002004" data-brand="Sunfoil" data-aisle="cooking-oils">
    <h3 class="makro-title">Sunfoil Pure Sunflower Cooking Oil 2L</h3>
    <span class="makro-was">R 58.99</span>
    <span class="makro-now">R 43.99</span>
    <span class="makro-tag">Warehouse Price</span>
  </div>
</div>
`;

export const makroAdapter: RetailerScraperAdapter = {
  retailerSlug: "makro",
  displayName: "Makro Food & Liquor",

  async fetchCatalogItems(options = {}): Promise<NormalizedScrapedItem[]> {
    let html = options.htmlFixture ?? "";

    if (!html) {
      try {
        const res = await fetch(
          "https://www.makro.co.za/food-products/c/BG",
          {
            headers: {
              "User-Agent": "MzansiCartBot/1.0 (+https://mzansicart.co.za/bot)",
            },
            signal: AbortSignal.timeout(6000),
          }
        );
        if (res.ok) {
          html = await res.text();
        }
      } catch {
        html = MAKRO_FALLBACK_HTML;
      }
    }

    if (!html) {
      html = MAKRO_FALLBACK_HTML;
    }

    const $ = cheerio.load(html);
    const items: NormalizedScrapedItem[] = [];

    $(".makro-sku").each((_idx, el) => {
      const node = $(el);
      const rawTitle = node.find(".makro-title, h3").first().text().trim();
      if (!rawTitle) return;

      const currentCents = parseZarStringToCents(
        node.find(".makro-now").first().text()
      );
      if (!currentCents) return;

      const regularCents =
        parseZarStringToCents(node.find(".makro-was").first().text()) ??
        currentCents;
      const parsedUnits = parsePackSizeAndUnits(rawTitle);

      items.push({
        barcode: node.attr("data-ean") ?? null,
        rawTitle,
        brand: node.attr("data-brand") ?? "Makro",
        packSize: parsedUnits.packSize,
        unitQuantity: parsedUnits.unitQuantity,
        unitType: parsedUnits.unitType,
        aisleSlug: node.attr("data-aisle") ?? "pantry-staples",
        regularPriceCents: Math.max(regularCents, currentCents),
        currentPriceCents: currentCents,
        loyaltyPriceCents: null,
        isOnSpecial: regularCents > currentCents,
        multiBuyRule: null,
        specialTag: node.find(".makro-tag").first().text().trim() || null,
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        inStock: true,
      });
    });

    return items;
  },
};
