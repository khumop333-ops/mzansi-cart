import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { moderateSubmission } from "@/lib/catalog-queries";

const ModerateBodySchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const configuredKey = process.env.ADMIN_API_KEY?.trim();
  if (configuredKey) {
    const headerKey = request.headers.get("x-admin-key");
    const session = await auth();
    if (headerKey !== configuredKey && session?.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const { id } = await context.params;
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ModerateBodySchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid moderation status", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = await moderateSubmission(id, parsed.data.status);
  if (!result) {
    return NextResponse.json(
      { error: "Submission not found" },
      { status: 404 }
    );
  }

  return NextResponse.json(result);
}
