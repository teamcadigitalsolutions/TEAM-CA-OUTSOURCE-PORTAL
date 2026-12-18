import { NextRequest, NextResponse } from "next/server";
import { requireAuthContext } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    const { results } = await db
      .prepare(
        `SELECT id, title, message, type, link_url, is_read, created_at
         FROM notifications
         WHERE org_id = ? AND user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`
      )
      .bind(ctx.orgId, ctx.userId)
      .all();

    return NextResponse.json({ notifications: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const body = (await req.json()) as { id?: string; markAll?: boolean };
    const db = await getDB();

    if (body.markAll) {
      await db
        .prepare(
          "UPDATE notifications SET is_read = 1 WHERE org_id = ? AND user_id = ?"
        )
        .bind(ctx.orgId, ctx.userId)
        .run();
    } else if (body.id) {
      await db
        .prepare(
          "UPDATE notifications SET is_read = 1 WHERE id = ? AND org_id = ? AND user_id = ?"
        )
        .bind(body.id, ctx.orgId, ctx.userId)
        .run();
    }

    return NextResponse.json({ updated: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
