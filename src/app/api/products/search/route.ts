import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SA_REGIONS } from "@/lib/constants";
import { searchCatalogProducts } from "@/lib/catalog-queries";
import { checkRateLimit } from "@/lib/cache";

const SearchQuerySchema = z.object({
  q: z.string().max(120).optional().default(""),
  aisle: z.string().max(64).optional().default("all-specials"),
  specialsOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  region: z
    .enum(SA_REGIONS as unknown as [string, ...string[]])
    .optional()
    .default("Gauteng"),
  availableStores: z.string().optional().default(""),
  loyaltyCards: z.string().optional().default(""),
  sort: z
    .enum(["specials_first", "cheapest", "biggest_discount", "unit_price"])
    .optional()
    .default("specials_first"),
});

export async function GET(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const rate = await checkRateLimit(`search:${clientIp}`, 120, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many search requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = SearchQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid search query parameters",
        details: parsed.error.flatten(),
      },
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

  const result = await searchCatalogProducts({
    q: parsed.data.q,
    aisle: parsed.data.aisle,
    specialsOnly: Boolean(parsed.data.specialsOnly),
    region: parsed.data.region as never,
    availableStores,
    loyaltyCards,
    sort: parsed.data.sort,
  });

  return NextResponse.json(result);
}
