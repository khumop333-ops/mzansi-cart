import { cron, eventType, Inngest, staticSchema } from "inngest";

export const catalogScrapeRequested = eventType("catalog/scrape.requested", {
  schema: staticSchema<{
    retailerSlug: "checkers" | "pick-n-pay" | "woolworths" | "makro";
    categoryQuery?: string;
  }>(),
});

export const leafletOcrRequested = eventType("leaflet/ocr.requested", {
  schema: staticSchema<{
    flyerId?: string;
    retailerSlug: "shoprite" | "boxer" | "spar";
    region: string;
    flyerImageUrl: string;
    flyerTitle?: string;
  }>(),
});

export const pricesUpdatedEvent = eventType("prices/updated", {
  schema: staticSchema<{
    retailerSlug: string;
    updatedProductIds: string[];
  }>(),
});

export const inngest = new Inngest({
  id: "mzansi-cart",
});

export { cron };
