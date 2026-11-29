import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq, or } from "drizzle-orm";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { loyaltyCards } from "@/db/schema";
import { sanitizeCardNumber } from "@/lib/loyalty-scanner";

const CreateLoyaltyCardSchema = z.object({
  programSlug: z.enum([
    "smart-shopper",
    "xtra-savings",
    "wrewards",
    "spar-rewards",
    "b-rewards",
    "mcard",
    "custom",
  ]),
  cardLabel: z.string().trim().min(1).max(80),
  retailerName: z.string().trim().max(80).nullable().optional(),
  cardNumber: z.string().trim().min(3).max(512),
  barcodeFormat: z
    .enum(["CODE_128", "EAN_13", "UPC_A", "QR_CODE", "PDF_417", "MANUAL"])
    .default("CODE_128"),
  cardPhotoDataUrl: z.string().max(450_000).nullable().optional(),
  isActiveForPricing: z.boolean().default(true),
});

function getGuestDeviceHeader(request: NextRequest): string | null {
  const raw = request.headers.get("x-device-id")?.trim() ?? "";
  return raw.length >= 8 && raw.length <= 128 ? raw : null;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id || null;
  const deviceId = getGuestDeviceHeader(request);

  if (!userId && !deviceId) {
    return NextResponse.json({ cards: [] });
  }

  const db = await getDb();
  const whereClause =
    userId && deviceId
      ? or(
          eq(loyaltyCards.userId, userId),
          eq(loyaltyCards.guestDeviceId, deviceId)
        )
      : userId
      ? eq(loyaltyCards.userId, userId)
      : eq(loyaltyCards.guestDeviceId, deviceId!);

  const rows = await db
    .select()
    .from(loyaltyCards)
    .where(whereClause)
    .orderBy(desc(loyaltyCards.createdAt));

  return NextResponse.json({
    cards: rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      programSlug: row.programSlug,
      cardLabel: row.cardLabel,
      retailerName: row.retailerName,
      cardNumber: row.cardNumber,
      barcodeFormat: row.barcodeFormat,
      cardPhotoDataUrl: row.cardPhotoDataUrl,
      isActiveForPricing: row.isActiveForPricing,
      createdAt: row.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CreateLoyaltyCardSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid loyalty card details",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const cleanNumber = sanitizeCardNumber(parsed.data.cardNumber);
  if (cleanNumber.length < 3) {
    return NextResponse.json(
      { error: "Card number must be at least 3 characters" },
      { status: 400 }
    );
  }

  const session = await auth();
  const userId = session?.user?.id || null;
  const deviceId = getGuestDeviceHeader(request);

  const db = await getDb();
  const [created] = await db
    .insert(loyaltyCards)
    .values({
      userId,
      guestDeviceId: deviceId,
      programSlug: parsed.data.programSlug,
      cardLabel: parsed.data.cardLabel,
      retailerName: parsed.data.retailerName ?? null,
      cardNumber: cleanNumber,
      barcodeFormat: parsed.data.barcodeFormat,
      cardPhotoDataUrl: parsed.data.cardPhotoDataUrl ?? null,
      isActiveForPricing: parsed.data.isActiveForPricing,
    })
    .returning();

  if (!created) {
    return NextResponse.json(
      { error: "Could not save loyalty card" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      card: {
        id: created.id,
        userId: created.userId,
        programSlug: created.programSlug,
        cardLabel: created.cardLabel,
        retailerName: created.retailerName,
        cardNumber: created.cardNumber,
        barcodeFormat: created.barcodeFormat,
        cardPhotoDataUrl: created.cardPhotoDataUrl,
        isActiveForPricing: created.isActiveForPricing,
        createdAt: created.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
