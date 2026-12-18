import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, clientSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);
    const { id } = await context.params;

    const body = await req.json();
    const data = clientSchema.partial().parse(body);

    const db = await getDB();
    const existing = await db
      .prepare("SELECT * FROM clients WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first<Record<string, unknown>>();

    if (!existing) {
      return NextResponse.json({ error: "Client not found." }, { status: 404 });
    }

    await db
      .prepare(
        `UPDATE clients SET
           company_name = ?,
           contact_name = ?,
           contact_email = ?,
           phone = ?,
           address = ?,
           billing_status = ?,
           notes = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND org_id = ?`
      )
      .bind(
        data.company_name ?? existing.company_name,
        data.contact_name ?? existing.contact_name,
        data.contact_email ?? existing.contact_email,
        data.phone !== undefined ? data.phone : existing.phone,
        data.address !== undefined ? data.address : existing.address,
        data.billing_status ?? existing.billing_status,
        data.notes !== undefined ? data.notes : existing.notes,
        id,
        ctx.orgId
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "client.updated",
      entityType: "client",
      entityId: id,
    });

    const updated = await db
      .prepare("SELECT * FROM clients WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ client: updated });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin"]);
    const { id } = await context.params;

    const db = await getDB();
    const res = await db
      .prepare("DELETE FROM clients WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .run();

    if (!res.meta.changes) {
      return NextResponse.json({ error: "Client not found." }, { status: 404 });
    }

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "client.deleted",
      entityType: "client",
      entityId: id,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
