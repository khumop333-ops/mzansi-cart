import type { SaRegion } from "@/db/schema";
import { RETAILER_CATALOG } from "@/lib/constants";
import { verifiedProducts } from "@/lib/verified-comparisons";
import { isOfferActive } from "@/lib/verified-offers";
import type { ProductSummaryInput, TrolleyLineInput } from "@/lib/pricing-engine";

export const comparisonProductId = (productId: string, retailer: string) => `compare:${productId}:${retailer}`;
export function comparisonToTrolleyLine(item: { productId: string; quantity: number; selectedRetailerSlug?: string | null }, region: SaRegion, now: Date): TrolleyLineInput {
  const productData = verifiedProducts.find(p => p.prices.some(price => comparisonProductId(p.id, price.retailer) === item.productId));
  const price = productData?.prices.find(p => comparisonProductId(productData.id, p.retailer) === item.productId);
  const meta = price && RETAILER_CATALOG.find(r => r.slug === price.retailer);
  const product: ProductSummaryInput = { id: item.productId, barcode: "", canonicalName: productData ? `${productData.title}${productData.quantity > 1 ? ` (${productData.quantity} packs)` : ""}` : "Unavailable older product", brand: "", packSize: productData?.quantity === 1 ? "1 item" : `${productData?.quantity ?? 0} packs`, unitQuantity: 1, unitType: "ea", aisleId: 0, aisleSlug: "pantry-staples", aisleName: productData?.aisle ?? "Products", imageUrl: "", isCombo: false };
  const retailer = meta ? { id: RETAILER_CATALOG.indexOf(meta) + 1, slug: meta.slug, name: meta.name, brandColor: meta.brandColor, loyaltyProgramName: meta.loyaltyProgramName } : null;
  const active = price && retailer && region === "Gauteng" && isOfferActive(price, now) && (!item.selectedRetailerSlug || item.selectedRetailerSlug === price.retailer);
  return { product, quantity: item.quantity, selectedRetailerSlug: item.selectedRetailerSlug, storePrices: active && price && retailer ? [{ productId: item.productId, retailerId: retailer.id, retailer, regularPriceCents: price.totalCents, currentPriceCents: price.totalCents, loyaltyPriceCents: null, isOnSpecial: true, discountPercent: null, multiBuyRule: null, specialTag: `${price.advertised}. ${price.terms} Valid until ${price.end}.`, validFrom: `${price.start}T00:00:00+02:00`, validUntil: `${price.end}T23:59:59.999+02:00`, inStock: true }] : [] };
}
