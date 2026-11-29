import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProductDetailWithHistory } from "@/lib/catalog-queries";

const DetailQuerySchema = z.object({
  availableStores: z.string().optional().default(""),
  loyaltyCards: z.string().optional().default(""),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length < 4) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = DetailQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const availableStores = parsed.data.availableStores
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const loyaltyCards = parsed.data.loyaltyCards
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const detail = await getProductDetailWithHistory(id, {
    availableStores,
    loyaltyCards,
  });

  if (!detail) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(detail);
}
