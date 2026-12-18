import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity, requireAuthContext, requireRole } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

const RESERVED_SLUGS = new Set([
  "api",
  "dashboard",
  "projects",
  "clients",
  "employees",
  "documents",
  "activity",
  "settings",
  "sign-in",
  "sign-up",
  "labs",
  "letterhead",
]);

const labSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9_-]+$/, "Slug must contain only lowercase letters, numbers, hyphens, or underscores."),
  name: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(240).optional().nullable(),
  logo_data_url: z.string().max(400_000).optional().nullable(),
  primary_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#0b78d0"),
});

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    const { results } = await db
      .prepare(
        `SELECT id, org_id, slug, name, tagline, logo_data_url, primary_color, status, created_at
         FROM labs
         WHERE org_id = ?
         ORDER BY created_at DESC`
      )
      .bind(ctx.orgId)
      .all();

    return NextResponse.json({ labs: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    requireRole(ctx, ["admin", "employee"]);

    const body = await req.json();
    const data = labSchema.parse(body);

    if (RESERVED_SLUGS.has(data.slug)) {
      return NextResponse.json(
        { error: `'${data.slug}' is a reserved portal route. Please choose another slug.` },
        { status: 400 }
      );
    }

    const db = await getDB();
    const existingSlug = await db
      .prepare("SELECT id, org_id FROM labs WHERE slug = ?")
      .bind(data.slug)
      .first<{ id: string; org_id: string }>();

    if (existingSlug && existingSlug.org_id !== ctx.orgId) {
      return NextResponse.json(
        { error: `Slug '${data.slug}' is already taken by another lab.` },
        { status: 409 }
      );
    }

    const id = existingSlug?.id ?? crypto.randomUUID();

    if (existingSlug) {
      await db
        .prepare(
          `UPDATE labs SET
             name = ?, tagline = ?, logo_data_url = ?, primary_color = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND org_id = ?`
        )
        .bind(
          data.name,
          data.tagline ?? null,
          data.logo_data_url ?? null,
          data.primary_color,
          id,
          ctx.orgId
        )
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO labs (id, org_id, slug, name, tagline, logo_data_url, primary_color)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          id,
          ctx.orgId,
          data.slug,
          data.name,
          data.tagline ?? null,
          data.logo_data_url ?? null,
          data.primary_color
        )
        .run();
    }

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: existingSlug ? "lab.updated" : "lab.created",
      entityType: "lab",
      entityId: id,
      metadata: { slug: data.slug, name: data.name },
    });

    const saved = await db
      .prepare("SELECT * FROM labs WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .first();

    return NextResponse.json({ lab: saved }, { status: existingSlug ? 200 : 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
