import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAdminReviewQueue } from "@/lib/catalog-queries";

export async function GET(request: NextRequest) {
  const configuredKey = process.env.ADMIN_API_KEY?.trim();
  // Existing sessions may have been issued by the former impersonable login.
  if (!(configuredKey && request.headers.get("x-admin-key") === configuredKey)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const queue = await getAdminReviewQueue();
  return NextResponse.json(queue);
}
