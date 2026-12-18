import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse, projectSchema } from "@/lib/validation";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    const { results } = await db
      .prepare(
        `SELECT p.*, c.company_name AS client_name
         FROM projects p
         LEFT JOIN clients c ON p.client_id = c.id AND c.org_id = p.org_id
         WHERE p.org_id = ?
         ORDER BY p.created_at DESC`
      )
      .bind(ctx.orgId)
      .all();

    return NextResponse.json({ projects: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);

    const body = await req.json();
    const data = projectSchema.parse(body);

    const db = await getDB();
    if (data.client_id) {
      const client = await db
        .prepare("SELECT id FROM clients WHERE id = ? AND org_id = ?")
        .bind(data.client_id, ctx.orgId)
        .first();
      if (!client) {
        return NextResponse.json(
          { error: "Referenced client not found in this organization." },
          { status: 400 }
        );
      }
    }

    const id = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO projects (id, org_id, client_id, name, description, status, priority, start_date, due_date, owner_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        ctx.orgId,
        data.client_id ?? null,
        data.name,
        data.description ?? null,
        data.status,
        data.priority,
        data.start_date ?? null,
        data.due_date ?? null,
        ctx.userId
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "project.created",
      entityType: "project",
      entityId: id,
      metadata: { name: data.name },
    });

    const created = await db
      .prepare("SELECT * FROM projects WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
