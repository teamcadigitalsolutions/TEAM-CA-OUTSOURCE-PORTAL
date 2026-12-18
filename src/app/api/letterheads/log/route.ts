import { NextRequest, NextResponse } from "next/server";
import { logActivity, requireAuthContext } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuthContext();
    const body = (await req.json()) as {
      templateName?: string;
      fileCount?: number;
      fileNames?: string[];
    };

    const db = await getDB();
    await logActivity(db, {
      orgId: ctx.orgId,
      actorUserId: ctx.userId,
      action: "letterhead.pdf_processed",
      entityType: "letterhead_template",
      metadata: {
        templateName: body.templateName || "Default",
        fileCount: body.fileCount ?? 1,
        fileNames: body.fileNames ?? [],
      },
    });

    return NextResponse.json({ logged: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
