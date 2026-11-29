import { ingestRetailerCatalogJob } from "@/jobs/ingest-retailer-catalog";
import { parseWeeklyLeafletOcrJob } from "@/jobs/parse-weekly-leaflet-ocr";
import { checkPriceAlertsJob } from "@/jobs/check-price-alerts";
import { expireSpecialsJob } from "@/jobs/expire-specials";

export const mzansiInngestFunctions = [
  ingestRetailerCatalogJob,
  parseWeeklyLeafletOcrJob,
  checkPriceAlertsJob,
  expireSpecialsJob,
];
