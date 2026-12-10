import { NextRequest, NextResponse } from "next/server";
export async function PATCH(request: NextRequest) {
  const key = process.env.ADMIN_API_KEY?.trim();
  if (!(key && request.headers.get("x-admin-key") === key)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ error: "Moderation publishing is paused until verified catalogue provenance is available." }, { status: 503 });
}
