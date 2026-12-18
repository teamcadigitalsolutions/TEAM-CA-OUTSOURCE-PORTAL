import { NextRequest, NextResponse } from "next/server";
import { requireAuthContext } from "@/lib/auth";
import { getDB, getR2 } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext();
    const { id } = await context.params;

    const db = await getDB();
    const doc = await db
      .prepare(
        `SELECT id, org_id, uploaded_by, file_name, mime_type, r2_key, visibility
         FROM documents
         WHERE id = ? AND org_id = ?`
      )
      .bind(id, ctx.orgId)
      .first<{
        id: string;
        org_id: string;
        uploaded_by: string;
        file_name: string;
        mime_type: string;
        r2_key: string;
        visibility: string;
      }>();

    if (!doc) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    // Enforce visibility permissions
    if (doc.visibility === "admin_employee" && ctx.role === "client") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (
      doc.visibility === "private" &&
      doc.uploaded_by !== ctx.userId &&
      ctx.role !== "admin"
    ) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const r2 = await getR2();
    const object = await r2.get(doc.r2_key);
    if (!object) {
      return NextResponse.json(
        { error: "File object not found in storage." },
        { status: 404 }
      );
    }

    const headers = new Headers();
    headers.set("Content-Type", doc.mime_type || "application/octet-stream");
    headers.set(
      "Content-Disposition",
      `attachment; filename="${doc.file_name}"`
    );
    headers.set("Cache-Control", "private, no-store");

    return new NextResponse(object.body as ReadableStream, {
      status: 200,
      headers,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
