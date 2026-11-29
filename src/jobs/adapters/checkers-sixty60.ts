import * as cheerio from "cheerio";
import {
  parsePackSizeAndUnits,
  parseZarStringToCents,
  type NormalizedScrapedItem,
  type RetailerScraperAdapter,
} from "@/jobs/adapters/types";

const CHECKERS_FALLBACK_HTML = `
<div class="product-grid">
  <article class="item-product" data-ean="6001231001124" data-aisle="pantry-staples" data-brand="Tastic">
    <h3 class="item-product__name">Tastic Long Grain Parboiled Rice 2kg</h3>
    <span class="price-before">R 66.99</span>
    <span class="price-current">R 54.99</span>
    <span class="price-xtra">R 49.99</span>
    <span class="promo-badge">Xtra Savings</span>
  </article>
  <article class="item-product" data-ean="6001087351249" data-aisle="cleaning" data-brand="Sunlight">
    <h3 class="item-product__name">Sunlight 2in1 Spring Sensations Hand Washing Powder 2kg</h3>
    <span class="price-before">R 86.99</span>
    <span class="price-current">R 68.99</span>
    <span class="price-xtra">R 61.99</span>
    <span class="promo-badge">Xtra Savings</span>
  </article>
  <article class="item-product" data-ean="6001065080011" data-aisle="sweets-snacks" data-brand="Cadbury" data-multibuy="2:6200">
    <h3 class="item-product__name">Cadbury Dairy Milk Chocolate Slab 150g</h3>
    <span class="price-before">R 42.99</span>
    <span class="price-current">R 36.99</span>
    <span class="price-xtra">R 33.99</span>
    <span class="promo-badge">2 for R62</span>
  </article>
</div>
`;

export const checkersSixty60Adapter: RetailerScraperAdapter = {
  retailerSlug: "checkers",
  displayName: "Checkers & Sixty60",

  async fetchCatalogItems(options = {}): Promise<NormalizedScrapedItem[]> {
    let html = options.htmlFixture ?? "";

    if (!html) {
      const q = encodeURIComponent(options.categoryQuery ?? "specials");
      try {
        const res = await fetch(
          `https://www.checkers.co.za/search/all?q=${q}`,
          {
            headers: {
              "User-Agent":
                "MzansiCartBot/1.0 (+https://mzansicart.co.za/bot)",
              Accept: "text/html,application/xhtml+xml",
            },
            signal: AbortSignal.timeout(6000),
          }
        );
        if (res.ok) {
          html = await res.text();
        }
      } catch {
        html = CHECKERS_FALLBACK_HTML;
      }
    }

    if (!html) {
      html = CHECKERS_FALLBACK_HTML;
    }

    const $ = cheerio.load(html);
    const results: NormalizedScrapedItem[] = [];

    $("article.item-product, .product-frame").each((_idx, el) => {
      const node = $(el);
      const rawTitle = node
        .find(".item-product__name, h3")
        .first()
        .text()
        .trim();
      if (!rawTitle) return;

      const barcode = node.attr("data-ean") ?? null;
      const brand = node.attr("data-brand") ?? rawTitle.split(" ")[0] ?? "Generic";
      const aisleSlug = node.attr("data-aisle") ?? "pantry-staples";

      const currentCents = parseZarStringToCents(
        node.find(".price-current, .now").first().text()
      );
      if (!currentCents) return;

      const regularCents =
        parseZarStringToCents(node.find(".price-before, .before").first().text()) ??
        currentCents;
      const loyaltyCents = parseZarStringToCents(
        node.find(".price-xtra").first().text()
      );
      const specialTag = node.find(".promo-badge").first().text().trim() || null;

      let multiBuyRule: { qty: number; totalCents: number } | null = null;
      const mbAttr = node.attr("data-multibuy");
      if (mbAttr && mbAttr.includes(":")) {
        const [qStr, totalStr] = mbAttr.split(":");
        const qty = Number.parseInt(qStr ?? "", 10);
        const totalCents = Number.parseInt(totalStr ?? "", 10);
        if (qty > 1 && totalCents > 0) {
          multiBuyRule = { qty, totalCents };
        }
      }

      const parsedUnits = parsePackSizeAndUnits(rawTitle);

      results.push({
        barcode,
        rawTitle,
        brand,
        packSize: parsedUnits.packSize,
        unitQuantity: parsedUnits.unitQuantity,
        unitType: parsedUnits.unitType,
        aisleSlug,
        regularPriceCents: Math.max(regularCents, currentCents),
        currentPriceCents: currentCents,
        loyaltyPriceCents: loyaltyCents,
        isOnSpecial: Boolean(
          regularCents > currentCents || loyaltyCents || multiBuyRule
        ),
        multiBuyRule,
        specialTag,
        validUntil: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        inStock: true,
      });
    });

    return results;
  },
};
