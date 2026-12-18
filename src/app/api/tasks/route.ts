import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, taskSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const projectId = req.nextUrl.searchParams.get("projectId");
    const db = await getDB();

    const query = projectId
      ? db
          .prepare(
            `SELECT t.*, p.name AS project_name
             FROM tasks t
             JOIN projects p ON t.project_id = p.id AND p.org_id = t.org_id
             WHERE t.org_id = ? AND t.project_id = ?
             ORDER BY t.created_at DESC`
          )
          .bind(ctx.orgId, projectId)
      : db
          .prepare(
            `SELECT t.*, p.name AS project_name
             FROM tasks t
             JOIN projects p ON t.project_id = p.id AND p.org_id = t.org_id
             WHERE t.org_id = ?
             ORDER BY t.created_at DESC`
          )
          .bind(ctx.orgId);

    const { results } = await query.all();
    return NextResponse.json({ tasks: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);

    const body = await req.json();
    const data = taskSchema.parse(body);

    const db = await getDB();
    const project = await db
      .prepare("SELECT id FROM projects WHERE id = ? AND org_id = ?")
      .bind(data.project_id, ctx.orgId)
      .first();

    if (!project) {
      return NextResponse.json(
        { error: "Project not found in this organization." },
        { status: 404 }
      );
    }

    const id = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO tasks (id, org_id, project_id, title, description, status, priority, due_date, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        ctx.orgId,
        data.project_id,
        data.title,
        data.description ?? null,
        data.status,
        data.priority,
        data.due_date ?? null,
        ctx.userId
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "task.created",
      entityType: "task",
      entityId: id,
      metadata: { title: data.title, project_id: data.project_id },
    });

    const created = await db
      .prepare("SELECT * FROM tasks WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ task: created }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
