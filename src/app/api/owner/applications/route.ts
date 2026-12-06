import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/api-guards";
import { recordActivity } from "@/lib/activity";
import { listAllApplications, toApplicationPublic, updateApplication, type ApplicationStatus } from "@/lib/applications";
import { APPLICATION_STATUSES } from "@/lib/rental-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const rows = await listAllApplications();
  return NextResponse.json({ applications: rows.map(toApplicationPublic) });
}

export async function PATCH(request: Request) {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const body = (await request.json()) as { id?: string; status?: ApplicationStatus; ownerNote?: string };
  if (!body.id) return NextResponse.json({ error: "Missing application." }, { status: 400 });
  if (body.status && !APPLICATION_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Unknown status." }, { status: 400 });
  }
  const row = await updateApplication(body.id, {
    status: body.status,
    ownerNote: body.ownerNote === undefined ? undefined : body.ownerNote.trim() || null,
  });
  if (!row) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  await recordActivity({
    customerId: row.customer_id,
    actorRole: "owner",
    kind: "application_updated",
    title: `Application ${row.status} for ${row.listing_title}`,
    detail: row.owner_note,
  });
  return NextResponse.json({ application: toApplicationPublic(row) });
}
