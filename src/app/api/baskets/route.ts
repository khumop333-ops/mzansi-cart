import { NextResponse } from "next/server";

// Existing basket storage references legacy product rows, not dated editorial offers.
export async function POST() {
  return NextResponse.json({ error: "Web links are unavailable for combos. Share the text list instead." }, { status: 503 });
}
