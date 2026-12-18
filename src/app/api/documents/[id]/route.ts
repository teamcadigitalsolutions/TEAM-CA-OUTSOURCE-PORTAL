import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext } from "@/lib/auth";
import { getDB, getR2 } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext();
    const { id } = await context.params;

    const db = await getDB();
    const doc = await db
      .prepare(
        "SELECT id, uploaded_by, r2_key, file_name FROM documents WHERE id = ? AND org_id = ?"
      )
      .bind(id, ctx.orgId)
      .first<{
        id: string;
        uploaded_by: string;
        r2_key: string;
        file_name: string;
      }>();

    if (!doc) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    if (ctx.role !== "admin" && doc.uploaded_by !== ctx.userId) {
      return NextResponse.json(
        { error: "Only administrators or the uploader can delete this file." },
        { status: 403 }
      );
    }

    const r2 = await getR2();
    await r2.delete(doc.r2_key);
    await db
      .prepare("DELETE FROM documents WHERE id = ? AND org_id = ?")
      .bind(id, ctx.orgId)
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "document.deleted",
      entityType: "document",
      entityId: id,
      metadata: { file_name: doc.file_name },
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
