import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SA_REGIONS } from "@/lib/constants";
import {
  getStorefrontMetadata,
  searchCatalogProducts,
} from "@/lib/catalog-queries";

const SpecialsQuerySchema = z.object({
  region: z
    .enum(SA_REGIONS as unknown as [string, ...string[]])
    .optional()
    .default("Gauteng"),
  retailer: z.string().optional().default(""),
  availableStores: z.string().optional().default(""),
  aisle: z.string().optional().default("all-specials"),
  liquorOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  loyaltyCards: z.string().optional().default(""),
  sort: z
    .enum(["biggest_discount", "ending_soonest", "cheapest", "specials_first"])
    .optional()
    .default("biggest_discount"),
});

export async function GET(request: NextRequest) {
  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = SpecialsQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid specials query", details: parsed.error.flatten() },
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

  const [specialsFeed, metadata] = await Promise.all([
    searchCatalogProducts({
      aisle: parsed.data.aisle,
      specialsOnly: true,
      region: parsed.data.region as never,
      retailer: parsed.data.retailer || undefined,
      availableStores,
      loyaltyCards,
      liquorOnly: Boolean(parsed.data.liquorOnly),
      sort: parsed.data.sort,
    }),
    getStorefrontMetadata(parsed.data.region as never),
  ]);

  return NextResponse.json({
    ...specialsFeed,
    flyers: metadata.flyers,
  });
}
