import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext } from "@/lib/auth";
import { getDB, getR2 } from "@/lib/cloudflare";
import {
  apiErrorResponse,
  sanitizeFileName,
  validateUploadFile,
} from "@/lib/validation";

const VALID_CATEGORIES = new Set([
  "client_document",
  "project_attachment",
  "report",
  "profile_image",
  "uploaded_image",
]);

const VALID_VISIBILITY = new Set(["org", "admin_employee", "private"]);

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    // Clients cannot see 'admin_employee' internal documents or other users' 'private' documents
    const { results } = await db
      .prepare(
        `SELECT d.id, d.org_id, d.project_id, d.client_id, d.title, d.file_name, d.mime_type, d.size_bytes, d.category, d.visibility, d.created_at,
                u.full_name AS uploaded_by_name
         FROM documents d
         LEFT JOIN users u ON d.uploaded_by = u.id
         WHERE d.org_id = ?
           AND (
             d.visibility = 'org'
             OR (d.visibility = 'admin_employee' AND ? IN ('admin', 'employee'))
             OR (d.visibility = 'private' AND d.uploaded_by = ?)
           )
         ORDER BY d.created_at DESC`
      )
      .bind(ctx.orgId, ctx.role, ctx.userId)
      .all();

    return NextResponse.json({ documents: results ?? [] });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const formData = await req.formData();

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "A valid file is required." },
        { status: 400 }
      );
    }

    const fileCheck = validateUploadFile(file);
    if (!fileCheck.ok) {
      return NextResponse.json({ error: fileCheck.error }, { status: 400 });
    }

    const title = String(formData.get("title") || file.name)
      .trim()
      .slice(0, 180);
    const categoryRaw = String(
      formData.get("category") || "client_document"
    ).trim();
    const category = VALID_CATEGORIES.has(categoryRaw)
      ? categoryRaw
      : "client_document";

    const visibilityRaw = String(formData.get("visibility") || "org").trim();
    const visibility = VALID_VISIBILITY.has(visibilityRaw)
      ? visibilityRaw
      : "org";

    // Clients can only upload org-visible or private documents
    const effectiveVisibility =
      ctx.role === "client" && visibility === "admin_employee"
        ? "org"
        : visibility;

    const projectId = formData.get("project_id")
      ? String(formData.get("project_id")).trim()
      : null;
    const clientId = formData.get("client_id")
      ? String(formData.get("client_id")).trim()
      : null;

    const docId = crypto.randomUUID();
    const safeName = sanitizeFileName(file.name);
    const r2Key = `orgs/${ctx.clerkOrgId}/${category}/${docId}-${safeName}`;

    const r2 = await getR2();
    const buffer = await file.arrayBuffer();
    await r2.put(r2Key, buffer, {
      httpMetadata: {
        contentType: file.type,
      },
      customMetadata: {
        orgId: ctx.orgId,
        uploadedBy: ctx.userId,
        originalName: safeName,
      },
    });

    const db = await getDB();
    await db
      .prepare(
        `INSERT INTO documents (id, org_id, project_id, client_id, uploaded_by, title, file_name, mime_type, size_bytes, r2_key, category, visibility)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        docId,
        ctx.orgId,
        projectId,
        clientId,
        ctx.userId,
        title || safeName,
        safeName,
        file.type,
        file.size,
        r2Key,
        category,
        effectiveVisibility
      )
      .run();

    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "document.uploaded",
      entityType: "document",
      entityId: docId,
      metadata: { file_name: safeName, category, size_bytes: file.size },
    });

    return NextResponse.json(
      {
        document: {
          id: docId,
          title: title || safeName,
          file_name: safeName,
          mime_type: file.type,
          size_bytes: file.size,
          category,
          visibility: effectiveVisibility,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return apiErrorResponse(err);
  }
}
