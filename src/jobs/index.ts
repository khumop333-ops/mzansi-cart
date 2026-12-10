import { ingestRetailerCatalogJob } from "@/jobs/ingest-retailer-catalog";
import { parseWeeklyLeafletOcrJob } from "@/jobs/parse-weekly-leaflet-ocr";
import { checkPriceAlertsJob } from "@/jobs/check-price-alerts";
import { expireSpecialsJob } from "@/jobs/expire-specials";

export const mzansiInngestFunctions = [
  // Disabled: scraper uses fixtures and fabricated expiry dates.
  // Disabled: OCR fallback generates example prices.
  // Disabled until price provenance is trustworthy.
  expireSpecialsJob,
];
