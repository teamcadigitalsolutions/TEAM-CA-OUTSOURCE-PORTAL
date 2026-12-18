import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, clientSchema } from "@/lib/validation";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    const { results } = await db
      .prepare(
        `SELECT id, org_id, company_name, contact_name, contact_email, phone, address, billing_status, notes, created_at, updated_at
         FROM clients
         WHERE org_id = ?
         ORDER BY created_at DESC`
      )
      .bind(ctx.orgId)
      .all();

    return NextResponse.json({ clients: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);

    const body = await req.json();
    const data = clientSchema.parse(body);

    const db = await getDB();
    const id = crypto.randomUUID();

    await db
      .prepare(
        `INSERT INTO clients (id, org_id, company_name, contact_name, contact_email, phone, address, billing_status, account_manager_id, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        ctx.orgId,
        data.company_name,
        data.contact_name,
        data.contact_email,
        data.phone ?? null,
        data.address ?? null,
        data.billing_status,
        ctx.userId,
        data.notes ?? null
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "client.created",
      entityType: "client",
      entityId: id,
      metadata: { company_name: data.company_name },
    });

    const created = await db
      .prepare("SELECT * FROM clients WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ client: created }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
