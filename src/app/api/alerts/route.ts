import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createPriceAlertRecord } from "@/lib/catalog-queries";

const CreateAlertSchema = z.object({
  productId: z.string().min(4),
  targetPriceRands: z.number().positive().max(25000),
  contactEmail: z.string().email().optional().or(z.literal("")),
});

export async function POST(request: NextRequest) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CreateAlertSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid price alert request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const session = await auth();
  const alert = await createPriceAlertRecord({
    userId: session?.user?.id || null,
    contactEmail:
      parsed.data.contactEmail || session?.user?.email || "shopper@mzansicart.co.za",
    productId: parsed.data.productId,
    targetPriceCents: Math.round(parsed.data.targetPriceRands * 100),
  });

  return NextResponse.json({ alert }, { status: 201 });
}
