import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createCrowdsourcedSubmissionRecord } from "@/lib/catalog-queries";
import { checkRateLimit } from "@/lib/cache";

const SubmissionBodySchema = z.object({
  retailerSlug: z.string().min(2),
  productId: z.string().nullable().optional(),
  rawProductName: z.string().min(2).max(160),
  packSize: z.string().max(40).nullable().optional(),
  aisleSlug: z.string().max(50).nullable().optional(),
  submittedPriceRands: z.number().positive().max(25000),
  regularPriceRands: z.number().positive().max(25000).nullable().optional(),
  isSpecial: z.boolean().default(true),
  isLoyalty: z.boolean().default(false),
  proofImageUrl: z.string().max(800_000).optional(),
});

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const rate = await checkRateLimit(`submit:${clientIp}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Submission rate limit reached. Try again in a minute." },
      { status: 429 }
    );
  }

  let payload: Record<string, unknown>;
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    let proofImageUrl = "/flyers/shopper-upload-placeholder.svg";
    const file = formData.get("proofImage");
    if (file instanceof File && file.size > 0 && file.size <= 600_000) {
      const arrayBuffer = await file.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      const mime = file.type || "image/jpeg";
      proofImageUrl = `data:${mime};base64,${base64}`;
    }

    payload = {
      retailerSlug: String(formData.get("retailerSlug") ?? ""),
      productId: formData.get("productId")
        ? String(formData.get("productId"))
        : null,
      rawProductName: String(formData.get("rawProductName") ?? ""),
      packSize: formData.get("packSize")
        ? String(formData.get("packSize"))
        : null,
      aisleSlug: formData.get("aisleSlug")
        ? String(formData.get("aisleSlug"))
        : "pantry-staples",
      submittedPriceRands: Number(formData.get("submittedPriceRands") ?? 0),
      regularPriceRands: formData.get("regularPriceRands")
        ? Number(formData.get("regularPriceRands"))
        : null,
      isSpecial: formData.get("isSpecial") !== "false",
      isLoyalty: formData.get("isLoyalty") === "true",
      proofImageUrl,
    };
  } else {
    try {
      payload = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
  }

  const parsed = SubmissionBodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid price submission",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const session = await auth();
  try {
    const created = await createCrowdsourcedSubmissionRecord({
      userId: session?.user?.id || null,
      retailerSlug: parsed.data.retailerSlug,
      productId: parsed.data.productId ?? null,
      rawProductName: parsed.data.rawProductName,
      packSize: parsed.data.packSize ?? null,
      aisleSlug: parsed.data.aisleSlug ?? "pantry-staples",
      submittedPriceCents: Math.round(parsed.data.submittedPriceRands * 100),
      regularPriceCents: parsed.data.regularPriceRands
        ? Math.round(parsed.data.regularPriceRands * 100)
        : null,
      isSpecial: parsed.data.isSpecial,
      isLoyalty: parsed.data.isLoyalty,
      proofImageUrl:
        parsed.data.proofImageUrl?.trim() ||
        "/flyers/shopper-upload-placeholder.svg",
    });

    return NextResponse.json({ submission: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not save submission",
      },
      { status: 400 }
    );
  }
}
