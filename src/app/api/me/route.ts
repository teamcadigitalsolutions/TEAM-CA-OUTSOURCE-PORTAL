import { NextResponse } from "next/server";
import { requireAuthContext } from "@/lib/auth";
import { getDB } from "@/lib/cloudflare";
import { apiErrorResponse } from "@/lib/validation";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const db = await getDB();

    const [clientsCount, projectsCount, tasksOpenCount, docsCount, unreadNotifs] =
      await Promise.all([
        db
          .prepare("SELECT COUNT(*) as count FROM clients WHERE org_id = ?")
          .bind(ctx.orgId)
          .first<{ count: number }>(),
        db
          .prepare(
            "SELECT COUNT(*) as count FROM projects WHERE org_id = ? AND status != 'archived'"
          )
          .bind(ctx.orgId)
          .first<{ count: number }>(),
        db
          .prepare(
            "SELECT COUNT(*) as count FROM tasks WHERE org_id = ? AND status != 'done'"
          )
          .bind(ctx.orgId)
          .first<{ count: number }>(),
        db
          .prepare("SELECT COUNT(*) as count FROM documents WHERE org_id = ?")
          .bind(ctx.orgId)
          .first<{ count: number }>(),
        db
          .prepare(
            "SELECT COUNT(*) as count FROM notifications WHERE org_id = ? AND user_id = ? AND is_read = 0"
          )
          .bind(ctx.orgId, ctx.userId)
          .first<{ count: number }>(),
      ]);

    return NextResponse.json({
      user: {
        id: ctx.userId,
        clerkUserId: ctx.clerkUserId,
        email: ctx.userEmail,
        name: ctx.userName,
        role: ctx.role,
      },
      organization: {
        id: ctx.orgId,
        clerkOrgId: ctx.clerkOrgId,
        name: ctx.orgName,
      },
      stats: {
        clients: clientsCount?.count ?? 0,
        projects: projectsCount?.count ?? 0,
        openTasks: tasksOpenCount?.count ?? 0,
        documents: docsCount?.count ?? 0,
        unreadNotifications: unreadNotifs?.count ?? 0,
      },
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
