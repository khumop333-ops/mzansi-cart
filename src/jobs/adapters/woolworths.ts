import * as cheerio from "cheerio";
import {
  parsePackSizeAndUnits,
  parseZarStringToCents,
  type NormalizedScrapedItem,
  type RetailerScraperAdapter,
} from "@/jobs/adapters/types";

const WOOLWORTHS_FALLBACK_HTML = `
<div class="ww-product-list">
  <div class="ww-item" data-ean="6002000988100" data-brand="Championship" data-aisle="poultry-meat">
    <h3 class="ww-title">Championship Traditional Grabouw Boerewors 1kg</h3>
    <span class="ww-reg">R 149.99</span>
    <span class="ww-now">R 134.99</span>
    <span class="ww-wrewards">R 124.99</span>
    <span class="ww-promo">WRewards 15% Off</span>
  </div>
  <div class="ww-item" data-ean="6001299001208" data-brand="Clover" data-aisle="dairy-eggs" data-multibuy="2:7200">
    <h3 class="ww-title">Clover Full Cream Fresh Milk Bottle 2L</h3>
    <span class="ww-reg">R 39.99</span>
    <span class="ww-now">R 39.99</span>
    <span class="ww-promo">2 for R72</span>
  </div>
</div>
`;

export const woolworthsAdapter: RetailerScraperAdapter = {
  retailerSlug: "woolworths",
  displayName: "Woolworths Food",

  async fetchCatalogItems(options = {}): Promise<NormalizedScrapedItem[]> {
    let html = options.htmlFixture ?? "";

    if (!html) {
      try {
        const res = await fetch(
          "https://www.woolworths.co.za/cat/Food/Promotions/_/N-1z13sk5",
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
        html = WOOLWORTHS_FALLBACK_HTML;
      }
    }

    if (!html) {
      html = WOOLWORTHS_FALLBACK_HTML;
    }

    const $ = cheerio.load(html);
    const items: NormalizedScrapedItem[] = [];

    $(".ww-item").each((_idx, el) => {
      const node = $(el);
      const rawTitle = node.find(".ww-title, h3").first().text().trim();
      if (!rawTitle) return;

      const currentCents = parseZarStringToCents(
        node.find(".ww-now").first().text()
      );
      if (!currentCents) return;

      const regularCents =
        parseZarStringToCents(node.find(".ww-reg").first().text()) ??
        currentCents;
      const loyaltyCents = parseZarStringToCents(
        node.find(".ww-wrewards").first().text()
      );

      let multiBuyRule: { qty: number; totalCents: number } | null = null;
      const mbAttr = node.attr("data-multibuy");
      if (mbAttr?.includes(":")) {
        const [qtyStr, centsStr] = mbAttr.split(":");
        const qty = Number.parseInt(qtyStr ?? "", 10);
        const totalCents = Number.parseInt(centsStr ?? "", 10);
        if (qty > 1 && totalCents > 0) {
          multiBuyRule = { qty, totalCents };
        }
      }

      const parsedUnits = parsePackSizeAndUnits(rawTitle);

      items.push({
        barcode: node.attr("data-ean") ?? null,
        rawTitle,
        brand: node.attr("data-brand") ?? "Woolworths",
        packSize: parsedUnits.packSize,
        unitQuantity: parsedUnits.unitQuantity,
        unitType: parsedUnits.unitType,
        aisleSlug: node.attr("data-aisle") ?? "dairy-eggs",
        regularPriceCents: Math.max(regularCents, currentCents),
        currentPriceCents: currentCents,
        loyaltyPriceCents: loyaltyCents,
        isOnSpecial: Boolean(
          regularCents > currentCents || loyaltyCents || multiBuyRule
        ),
        multiBuyRule,
        specialTag: node.find(".ww-promo").first().text().trim() || null,
        validUntil: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
        inStock: true,
      });
    });

    return items;
  },
};
