import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

const settingUpdateSchema = z.object({
  setting_key: z.string().trim().min(1).max(80),
  setting_value: z.record(z.unknown()),
});

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    const { results } = await db
      .prepare(
        `SELECT setting_key, setting_value_json, updated_at
         FROM app_settings
         WHERE org_id = ?`
      )
      .bind(ctx.orgId)
      .all<{
        setting_key: string;
        setting_value_json: string;
        updated_at: string;
      }>();

    const settings: Record<string, unknown> = {};
    for (const row of results ?? []) {
      try {
        settings[row.setting_key] = JSON.parse(row.setting_value_json);
      } catch {
        settings[row.setting_key] = row.setting_value_json;
      }
    }

    return NextResponse.json({ settings });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin"]);

    const body = await req.json();
    const data = settingUpdateSchema.parse(body);

    const db = await getDB();
    await db
      .prepare(
        `INSERT INTO app_settings (id, org_id, setting_key, setting_value_json, updated_by)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(org_id, setting_key) DO UPDATE SET
           setting_value_json = excluded.setting_value_json,
           updated_by = excluded.updated_by,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
      )
      .bind(
        crypto.randomUUID(),
        ctx.orgId,
        data.setting_key,
        JSON.stringify(data.setting_value),
        ctx.userId
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "settings.updated",
      entityType: "app_settings",
      metadata: { setting_key: data.setting_key },
    });

    return NextResponse.json({ saved: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
