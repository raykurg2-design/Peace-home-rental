import { NextResponse } from "next/server";
import { listPublicListings } from "@/lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const listings = await listPublicListings();
    return NextResponse.json({ listings });
  } catch (error) {
    console.error("list public listings failed", error);
    return NextResponse.json({ error: "Could not load listings." }, { status: 500 });
  }
}
