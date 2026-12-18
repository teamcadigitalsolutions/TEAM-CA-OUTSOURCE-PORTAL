import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, taskSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);
    const { id } = await context.params;

    const body = await req.json();
    const data = taskSchema.partial().parse(body);

    const db = await getDB();
    const existing = await db
      .prepare("SELECT * FROM tasks WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first<Record<string, unknown>>();

    if (!existing) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    await db
      .prepare(
        `UPDATE tasks SET
           title = ?,
           description = ?,
           status = ?,
           priority = ?,
           due_date = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND org_id = ?`
      )
      .bind(
        data.title ?? existing.title,
        data.description !== undefined
          ? data.description
          : existing.description,
        data.status ?? existing.status,
        data.priority ?? existing.priority,
        data.due_date !== undefined ? data.due_date : existing.due_date,
        id,
        ctx.orgId
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "task.updated",
      entityType: "task",
      entityId: id,
    });

    const updated = await db
      .prepare("SELECT * FROM tasks WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ task: updated });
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
    requireRole(ctx, ["admin", "employee"]);
    const { id } = await context.params;

    const db = await getDB();
    const res = await db
      .prepare("DELETE FROM tasks WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .run();

    if (!res.meta.changes) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "task.deleted",
      entityType: "task",
      entityId: id,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
