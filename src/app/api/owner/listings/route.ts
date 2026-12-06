import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/api-guards";
import { listCatalog, parseListingInput, saveListing, uniqueSlug, type ListingInput } from "@/lib/catalog";
import type { ListingStatus } from "@/lib/listings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  try {
    const listings = await listCatalog();
    return NextResponse.json({ listings });
  } catch (error) {
    console.error("owner listings failed", error);
    return NextResponse.json({ error: "Could not load listings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  try {
    const body = (await request.json()) as ListingInput;
    const slug = await uniqueSlug(body.slug || `${body.street} ${body.city}`);
    const parsed = parseListingInput(body, slug);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    await saveListing(parsed.listing);
    return NextResponse.json({ listing: parsed.listing });
  } catch (error) {
    console.error("create listing failed", error);
    return NextResponse.json({ error: "Could not save the listing." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  try {
    const body = (await request.json()) as ListingInput & { slug: string; status: ListingStatus };
    if (!body.slug?.trim()) return NextResponse.json({ error: "Missing listing." }, { status: 400 });
    const parsed = parseListingInput(body, body.slug.trim());
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    await saveListing(parsed.listing);
    return NextResponse.json({ listing: parsed.listing });
  } catch (error) {
    console.error("update listing failed", error);
    return NextResponse.json({ error: "Could not save the listing." }, { status: 500 });
  }
}
