import type { SaRegion } from "@/db/schema";
import { RETAILER_CATALOG } from "@/lib/constants";
import { isOfferActive, verifiedOffers } from "@/lib/verified-offers";
import type { ProductSummaryInput, TrolleyLineInput } from "@/lib/pricing-engine";

export const offerProductId = (id: string) => `offer:${id}`;

// Each line is a whole promotional bundle, not a single unit of a multibuy.
// Re-evaluate region and validity every time a trolley is calculated.
export function offerToTrolleyLine(item: { productId: string; quantity: number; selectedRetailerSlug?: string | null }, region: SaRegion, now: Date): TrolleyLineInput {
  const offer = verifiedOffers.find((o) => offerProductId(o.id) === item.productId);
  const meta = offer && RETAILER_CATALOG.find((r) => r.slug === offer.retailer);
  const product: ProductSummaryInput = {
    id: item.productId, barcode: "", canonicalName: offer?.title ?? "Unavailable item from an older catalogue",
    brand: offer?.retailerName ?? "", packSize: offer ? "complete combo" : "Unavailable", unitQuantity: 1,
    unitType: "ea", aisleId: 0, aisleSlug: "combo-deals", aisleName: "Combos", imageUrl: "", isCombo: true,
  };
  const active = offer && meta && region === "Gauteng" && offer.regions.includes(region) && isOfferActive(offer, now);
  const retailer = meta ? { id: RETAILER_CATALOG.indexOf(meta) + 1, slug: meta.slug, name: meta.name, brandColor: meta.brandColor, loyaltyProgramName: meta.loyaltyProgramName } : null;
  return {
    product, quantity: item.quantity, selectedRetailerSlug: item.selectedRetailerSlug,
    storePrices: active && retailer ? [{ productId: item.productId, retailerId: retailer.id, retailer,
      regularPriceCents: offer.priceCents, currentPriceCents: offer.priceCents, loyaltyPriceCents: null,
      isOnSpecial: true, discountPercent: null, multiBuyRule: null,
      specialTag: `${offer.price}. ${offer.terms} Valid until ${offer.end}.`, validFrom: `${offer.start}T00:00:00+02:00`,
      validUntil: `${offer.end}T23:59:59.999+02:00`, inStock: true }] : [],
  };
}
