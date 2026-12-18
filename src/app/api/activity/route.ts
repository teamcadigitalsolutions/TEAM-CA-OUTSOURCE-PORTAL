import { NextResponse } from "next/server";
import { requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);

    const db = await getDB();
    const { results } = await db
      .prepare(
        `SELECT a.id, a.action, a.entity_type, a.entity_id, a.metadata_json, a.created_at,
                u.full_name AS actor_name, u.email AS actor_email
         FROM activity_logs a
         LEFT JOIN users u ON a.actor_user_id = u.id
         WHERE a.org_id = ?
         ORDER BY a.created_at DESC
         LIMIT 100`
      )
      .bind(ctx.orgId)
      .all();

    return NextResponse.json({ logs: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
