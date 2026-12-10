import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SA_REGIONS } from "@/lib/constants";
import { computeTrolleyCheckout } from "@/lib/catalog-queries";

const CheckoutBodySchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        selectedRetailerSlug: z.string().nullable().optional(),
      })
    )
    .max(200),
  availableRetailerSlugs: z.array(z.string()).default([]),
  activeLoyaltyCards: z.array(z.string()).default([]),
  region: z.enum(SA_REGIONS as unknown as [string, ...string[]]).default("Gauteng"),
  shareUrl: z.string().url().optional(),
});

export async function POST(request: NextRequest) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CheckoutBodySchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid trolley checkout payload",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const result = await computeTrolleyCheckout({ ...parsed.data, region: parsed.data.region as never });
  return NextResponse.json(result);
}
