import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({ error: "Price alerts are paused until verified catalogue prices are available." }, { status: 503 });
}
