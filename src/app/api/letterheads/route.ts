import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

const templateSchema = z.object({
  id: z.string().trim().optional(),
  lab_id: z.string().trim().optional().nullable(),
  name: z.string().trim().min(1).max(120),
  header_data_url: z.string().max(1_000_000).optional().nullable(),
  footer_data_url: z.string().max(1_000_000).optional().nullable(),
  leftside_data_url: z.string().max(1_000_000).optional().nullable(),
  watermark_data_url: z.string().max(1_000_000).optional().nullable(),
  header_height_pt: z.coerce.number().int().min(10).max(300).default(90),
  header_top_offset_pt: z.coerce.number().int().min(10).max(300).default(86),
  footer_height_pt: z.coerce.number().int().min(10).max(250).default(42),
  leftside_width_pt: z.coerce.number().int().min(5).max(150).default(28),
  watermark_opacity: z.coerce.number().min(0.02).max(1).default(0.12),
  show_page_numbers: z.boolean().default(true),
});

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    const { results } = await db
      .prepare(
        `SELECT t.*, l.name AS lab_name, l.slug AS lab_slug
         FROM letterhead_templates t
         LEFT JOIN labs l ON t.lab_id = l.id
         WHERE t.org_id = ?
         ORDER BY t.created_at DESC`
      )
      .bind(ctx.orgId)
      .all();

    return NextResponse.json({ templates: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);

    const body = await req.json();
    const data = templateSchema.parse(body);

    const db = await getDB();
    const id = data.id || crypto.randomUUID();

    if (data.id) {
      await db
        .prepare(
          `UPDATE letterhead_templates SET
             lab_id = ?, name = ?,
             header_data_url = COALESCE(?, header_data_url),
             footer_data_url = COALESCE(?, footer_data_url),
             leftside_data_url = COALESCE(?, leftside_data_url),
             watermark_data_url = COALESCE(?, watermark_data_url),
             header_height_pt = ?, header_top_offset_pt = ?,
             footer_height_pt = ?, leftside_width_pt = ?,
             watermark_opacity = ?, show_page_numbers = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND org_id = ?`
        )
        .bind(
          data.lab_id ?? null,
          data.name,
          data.header_data_url ?? null,
          data.footer_data_url ?? null,
          data.leftside_data_url ?? null,
          data.watermark_data_url ?? null,
          data.header_height_pt,
          data.header_top_offset_pt,
          data.footer_height_pt,
          data.leftside_width_pt,
          data.watermark_opacity,
          data.show_page_numbers ? 1 : 0,
          id,
          ctx.orgId
        )
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO letterhead_templates (
             id, org_id, lab_id, name,
             header_data_url, footer_data_url, leftside_data_url, watermark_data_url,
             header_height_pt, header_top_offset_pt, footer_height_pt, leftside_width_pt,
             watermark_opacity, show_page_numbers
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          id,
          ctx.orgId,
          data.lab_id ?? null,
          data.name,
          data.header_data_url ?? null,
          data.footer_data_url ?? null,
          data.leftside_data_url ?? null,
          data.watermark_data_url ?? null,
          data.header_height_pt,
          data.header_top_offset_pt,
          data.footer_height_pt,
          data.leftside_width_pt,
          data.watermark_opacity,
          data.show_page_numbers ? 1 : 0
        )
        .run();
    }

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: data.id ? "letterhead.updated" : "letterhead.created",
      entityType: "letterhead_template",
      entityId: id,
      metadata: { name: data.name },
    });

    const saved = await db
      .prepare("SELECT * FROM letterhead_templates WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json(
      { template: saved },
      { status: data.id ? 200 : 201 }
    );
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin"]);

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Template id is required." },
        { status: 400 }
      );
    }

    const db = await getDB();
    await db
      .prepare("DELETE FROM letterhead_templates WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .run();

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
