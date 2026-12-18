import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, employeeSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin"]);
    const { id } = await context.params;

    const body = await req.json();
    const data = employeeSchema.partial().parse(body);

    const db = await getDB();
    const existing = await db
      .prepare("SELECT * FROM employees WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first<Record<string, unknown>>();

    if (!existing) {
      return NextResponse.json(
        { error: "Employee not found." },
        { status: 404 }
      );
    }

    await db
      .prepare(
        `UPDATE employees SET
           employee_code = ?,
           full_name = ?,
           email = ?,
           job_title = ?,
           department = ?,
           phone = ?,
           status = ?,
           hired_at = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND org_id = ?`
      )
      .bind(
        data.employee_code !== undefined
          ? data.employee_code
          : existing.employee_code,
        data.full_name ?? existing.full_name,
        data.email ?? existing.email,
        data.job_title ?? existing.job_title,
        data.department !== undefined ? data.department : existing.department,
        data.phone !== undefined ? data.phone : existing.phone,
        data.status ?? existing.status,
        data.hired_at !== undefined ? data.hired_at : existing.hired_at,
        id,
        ctx.orgId
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "employee.updated",
      entityType: "employee",
      entityId: id,
    });

    const updated = await db
      .prepare("SELECT * FROM employees WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ employee: updated });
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
      .prepare("DELETE FROM employees WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .run();

    if (!res.meta.changes) {
      return NextResponse.json(
        { error: "Employee not found." },
        { status: 404 }
      );
    }

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "employee.deleted",
      entityType: "employee",
      entityId: id,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
