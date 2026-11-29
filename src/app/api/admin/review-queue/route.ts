import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAdminReviewQueue } from "@/lib/catalog-queries";

export async function GET(request: NextRequest) {
  const configuredKey = process.env.ADMIN_API_KEY?.trim();
  if (configuredKey) {
    const headerKey = request.headers.get("x-admin-key");
    const session = await auth();
    if (headerKey !== configuredKey && session?.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const queue = await getAdminReviewQueue();
  return NextResponse.json(queue);
}
