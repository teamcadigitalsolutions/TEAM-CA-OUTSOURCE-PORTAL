import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, employeeSchema } from "@/lib/validation";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);

    const db = await getDB();
    const { results } = await db
      .prepare(
        `SELECT id, org_id, employee_code, full_name, email, job_title, department, phone, status, hired_at, created_at
         FROM employees
         WHERE org_id = ?
         ORDER BY full_name ASC`
      )
      .bind(ctx.orgId)
      .all();

    return NextResponse.json({ employees: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin"]);

    const body = await req.json();
    const data = employeeSchema.parse(body);

    const db = await getDB();
    const id = crypto.randomUUID();

    await db
      .prepare(
        `INSERT INTO employees (id, org_id, employee_code, full_name, email, job_title, department, phone, status, hired_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        ctx.orgId,
        data.employee_code ?? null,
        data.full_name,
        data.email,
        data.job_title,
        data.department ?? null,
        data.phone ?? null,
        data.status,
        data.hired_at ?? null
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "employee.created",
      entityType: "employee",
      entityId: id,
      metadata: { full_name: data.full_name, job_title: data.job_title },
    });

    const created = await db
      .prepare("SELECT * FROM employees WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ employee: created }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
