import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, projectSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);
    const { id } = await context.params;

    const body = await req.json();
    const data = projectSchema.partial().parse(body);

    const db = await getDB();
    const existing = await db
      .prepare("SELECT * FROM projects WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first<Record<string, unknown>>();

    if (!existing) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 }
      );
    }

    await db
      .prepare(
        `UPDATE projects SET
           client_id = ?,
           name = ?,
           description = ?,
           status = ?,
           priority = ?,
           start_date = ?,
           due_date = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND org_id = ?`
      )
      .bind(
        data.client_id !== undefined ? data.client_id : existing.client_id,
        data.name ?? existing.name,
        data.description !== undefined
          ? data.description
          : existing.description,
        data.status ?? existing.status,
        data.priority ?? existing.priority,
        data.start_date !== undefined ? data.start_date : existing.start_date,
        data.due_date !== undefined ? data.due_date : existing.due_date,
        id,
        ctx.orgId
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "project.updated",
      entityType: "project",
      entityId: id,
    });

    const updated = await db
      .prepare("SELECT * FROM projects WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ project: updated });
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
      .prepare("DELETE FROM projects WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .run();

    if (!res.meta.changes) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 }
      );
    }

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "project.deleted",
      entityType: "project",
      entityId: id,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
