import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/api-guards";
import { listContacts, toContactPublic, updateContactStatus } from "@/lib/contacts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = new Set(["new", "read", "archived"]);

export async function GET() {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const rows = await listContacts();
  return NextResponse.json({ messages: rows.map(toContactPublic) });
}

export async function PATCH(request: Request) {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const body = (await request.json()) as { id?: string; status?: string };
  if (!body.id || !body.status || !STATUSES.has(body.status)) {
    return NextResponse.json({ error: "Choose a message and a status." }, { status: 400 });
  }
  const row = await updateContactStatus(body.id, body.status);
  if (!row) return NextResponse.json({ error: "Message not found." }, { status: 404 });
  return NextResponse.json({ message: toContactPublic(row) });
}
