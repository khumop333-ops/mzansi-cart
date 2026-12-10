import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({ error: "Price submissions are temporarily paused while verification is improved." }, { status: 503 });
}
