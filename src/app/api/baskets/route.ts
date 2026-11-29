import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createSavedBasket } from "@/lib/catalog-queries";

const CreateBasketSchema = z.object({
  name: z.string().min(1).max(80).default("My Mzansi Grocery List"),
  availableRetailerSlugs: z.array(z.string()).default([]),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        selectedRetailerSlug: z.string().nullable().optional(),
      })
    )
    .min(1)
    .max(200),
});

export async function POST(request: NextRequest) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CreateBasketSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid basket payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const session = await auth();
  const created = await createSavedBasket({
    userId: session?.user?.id || null,
    name: parsed.data.name,
    availableRetailerSlugs: parsed.data.availableRetailerSlugs,
    items: parsed.data.items,
  });

  return NextResponse.json(created, { status: 201 });
}
