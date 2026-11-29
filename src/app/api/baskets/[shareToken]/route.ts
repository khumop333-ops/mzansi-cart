import { NextRequest, NextResponse } from "next/server";
import { getSavedBasketByToken } from "@/lib/catalog-queries";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ shareToken: string }> }
) {
  const { shareToken } = await context.params;
  if (!shareToken) {
    return NextResponse.json({ error: "Missing share token" }, { status: 400 });
  }

  const loyaltyParam = request.nextUrl.searchParams.get("loyaltyCards") ?? "";
  const loyaltyCards = loyaltyParam
    ? loyaltyParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  const basketData = await getSavedBasketByToken(shareToken, loyaltyCards);
  if (!basketData) {
    return NextResponse.json(
      { error: "Shared basket not found" },
      { status: 404 }
    );
  }

  return NextResponse.json(basketData);
}
