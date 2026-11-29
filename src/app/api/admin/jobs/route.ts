import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runRetailerCatalogIngestion } from "@/jobs/ingest-retailer-catalog";
import { runWeeklyLeafletOcrPipeline } from "@/jobs/parse-weekly-leaflet-ocr";
import { runPriceAlertSweep } from "@/jobs/check-price-alerts";

const TriggerJobSchema = z.discriminatedUnion("job", [
  z.object({
    job: z.literal("ingest-retailer-catalog"),
    retailerSlug: z.enum(["checkers", "pick-n-pay", "woolworths", "makro"]),
  }),
  z.object({
    job: z.literal("parse-weekly-leaflet-ocr"),
    retailerSlug: z.enum(["shoprite", "boxer", "spar"]),
    flyerImageUrl: z
      .string()
      .default("/flyers/boxer-gauteng-weekend-scan.jpg"),
  }),
  z.object({
    job: z.literal("check-price-alerts"),
  }),
]);

export async function POST(request: NextRequest) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = TriggerJobSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid job trigger request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.job === "ingest-retailer-catalog") {
    const result = await runRetailerCatalogIngestion(parsed.data.retailerSlug);
    return NextResponse.json({ ok: true, result });
  }

  if (parsed.data.job === "parse-weekly-leaflet-ocr") {
    const result = await runWeeklyLeafletOcrPipeline({
      retailerSlug: parsed.data.retailerSlug,
      flyerImageUrl: parsed.data.flyerImageUrl,
    });
    return NextResponse.json({ ok: true, result });
  }

  const result = await runPriceAlertSweep();
  return NextResponse.json({ ok: true, result });
}
