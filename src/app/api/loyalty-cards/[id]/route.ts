import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, or } from "drizzle-orm";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { loyaltyCards } from "@/db/schema";
import { sanitizeCardNumber } from "@/lib/loyalty-scanner";

const UpdateLoyaltyCardSchema = z.object({
  programSlug: z
    .enum([
      "smart-shopper",
      "xtra-savings",
      "wrewards",
      "spar-rewards",
      "b-rewards",
      "mcard",
      "custom",
    ])
    .optional(),
  cardLabel: z.string().trim().min(1).max(80).optional(),
  retailerName: z.string().trim().max(80).nullable().optional(),
  cardNumber: z.string().trim().min(3).max(512).optional(),
  barcodeFormat: z
    .enum(["CODE_128", "EAN_13", "UPC_A", "QR_CODE", "PDF_417", "MANUAL"])
    .optional(),
  isActiveForPricing: z.boolean().optional(),
});

function buildOwnerWhere(
  id: string,
  userId: string | null,
  deviceId: string | null
) {
  if (userId && deviceId) {
    return and(
      eq(loyaltyCards.id, id),
      or(
        eq(loyaltyCards.userId, userId),
        eq(loyaltyCards.guestDeviceId, deviceId)
      )
    );
  }
  if (userId) {
    return and(eq(loyaltyCards.id, id), eq(loyaltyCards.userId, userId));
  }
  if (deviceId) {
    return and(
      eq(loyaltyCards.id, id),
      eq(loyaltyCards.guestDeviceId, deviceId)
    );
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await auth();
  const userId = session?.user?.id || null;
  const rawDevice = request.headers.get("x-device-id")?.trim() ?? "";
  const deviceId =
    rawDevice.length >= 8 && rawDevice.length <= 128 ? rawDevice : null;

  const ownerCondition = buildOwnerWhere(id, userId, deviceId);
  if (!ownerCondition) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = UpdateLoyaltyCardSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updates: Partial<typeof loyaltyCards.$inferInsert> = {};
  if (parsed.data.programSlug !== undefined) {
    updates.programSlug = parsed.data.programSlug;
  }
  if (parsed.data.cardLabel !== undefined) {
    updates.cardLabel = parsed.data.cardLabel;
  }
  if (parsed.data.retailerName !== undefined) {
    updates.retailerName = parsed.data.retailerName;
  }
  if (parsed.data.cardNumber !== undefined) {
    updates.cardNumber = sanitizeCardNumber(parsed.data.cardNumber);
  }
  if (parsed.data.barcodeFormat !== undefined) {
    updates.barcodeFormat = parsed.data.barcodeFormat;
  }
  if (parsed.data.isActiveForPricing !== undefined) {
    updates.isActiveForPricing = parsed.data.isActiveForPricing;
  }

  const db = await getDb();
  const [updated] = await db
    .update(loyaltyCards)
    .set(updates)
    .where(ownerCondition)
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  return NextResponse.json({
    card: {
      id: updated.id,
      userId: updated.userId,
      programSlug: updated.programSlug,
      cardLabel: updated.cardLabel,
      retailerName: updated.retailerName,
      cardNumber: updated.cardNumber,
      barcodeFormat: updated.barcodeFormat,
      cardPhotoDataUrl: updated.cardPhotoDataUrl,
      isActiveForPricing: updated.isActiveForPricing,
      createdAt: updated.createdAt.toISOString(),
    },
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await auth();
  const userId = session?.user?.id || null;
  const rawDevice = request.headers.get("x-device-id")?.trim() ?? "";
  const deviceId =
    rawDevice.length >= 8 && rawDevice.length <= 128 ? rawDevice : null;

  const ownerCondition = buildOwnerWhere(id, userId, deviceId);
  if (!ownerCondition) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getDb();
  const deleted = await db
    .delete(loyaltyCards)
    .where(ownerCondition)
    .returning({ id: loyaltyCards.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  return NextResponse.json({ deletedId: id });
}
