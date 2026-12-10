import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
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
  const configuredKey = process.env.ADMIN_API_KEY?.trim();
  // Existing sessions may have been issued by the former impersonable login.
  if (!(configuredKey && request.headers.get("x-admin-key") === configuredKey)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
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
    return NextResponse.json({ error: "Ingestion disabled until a verified regional feed is available" }, { status: 503 });
  }

  if (parsed.data.job === "parse-weekly-leaflet-ocr") {
    return NextResponse.json({ error: "OCR ingestion disabled until verified extraction is available" }, { status: 503 });
  }

  return NextResponse.json({ error: "Price alerts disabled until verified prices are available" }, { status: 503 });
}
