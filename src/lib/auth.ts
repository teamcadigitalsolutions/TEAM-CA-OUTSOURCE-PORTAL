import type { D1Database } from "@cloudflare/workers-types";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getDB } from "./cloudflare";

export type PortalRole = "admin" | "employee" | "client";

export interface AuthContext {
  clerkUserId: string;
  clerkOrgId: string;
  userId: string;
  orgId: string;
  role: PortalRole;
  userEmail: string;
  userName: string;
  orgName: string;
}

export class AuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function mapClerkRole(orgRole?: string | null): PortalRole {
  if (orgRole === "org:admin") return "admin";
  if (orgRole === "org:employee") return "employee";
  return "client";
}

/**
 * Verifies Clerk authentication, enforces active organization membership,
 * and ensures lightweight D1 reference records exist (without storing credentials).
 */
export async function requireAuthContext(): Promise<AuthContext> {
  const session = await auth();

  if (!session.userId) {
    throw new AuthError(401, "Authentication required.");
  }
  if (!session.orgId) {
    throw new AuthError(
      403,
      "An active organization is required to access portal resources."
    );
  }

  const role = mapClerkRole(session.orgRole);
  const db = await getDB();

  // Look up existing D1 references first to avoid extra Clerk API calls on every request
  const existingOrg = await db
    .prepare("SELECT id, name FROM organizations WHERE clerk_org_id = ?")
    .bind(session.orgId)
    .first<{ id: string; name: string }>();

  const existingUser = await db
    .prepare("SELECT id, email, full_name FROM users WHERE clerk_user_id = ?")
    .bind(session.userId)
    .first<{ id: string; email: string; full_name: string }>();

  let orgId = existingOrg?.id;
  let orgName = existingOrg?.name ?? "Organization";
  let userId = existingUser?.id;
  let userEmail = existingUser?.email ?? "";
  let userName = existingUser?.full_name ?? "Portal User";

  if (!orgId) {
    orgId = crypto.randomUUID();
    orgName = session.orgSlug || "Client Organization";
    await db
      .prepare(
        `INSERT INTO organizations (id, clerk_org_id, name, slug)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(clerk_org_id) DO NOTHING`
      )
      .bind(orgId, session.orgId, orgName, session.orgSlug ?? null)
      .run();

    const fetchedOrg = await db
      .prepare("SELECT id, name FROM organizations WHERE clerk_org_id = ?")
      .bind(session.orgId)
      .first<{ id: string; name: string }>();
    if (fetchedOrg) {
      orgId = fetchedOrg.id;
      orgName = fetchedOrg.name;
    }
  }

  if (!userId) {
    const clerkUser = await currentUser();
    userEmail =
      clerkUser?.primaryEmailAddress?.emailAddress ??
      clerkUser?.emailAddresses?.[0]?.emailAddress ??
      "unknown@teamca.in";
    userName =
      [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
      clerkUser?.username ||
      userEmail;
    userId = crypto.randomUUID();

    await db
      .prepare(
        `INSERT INTO users (id, clerk_user_id, email, full_name)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(clerk_user_id) DO NOTHING`
      )
      .bind(userId, session.userId, userEmail, userName)
      .run();

    const fetchedUser = await db
      .prepare("SELECT id, email, full_name FROM users WHERE clerk_user_id = ?")
      .bind(session.userId)
      .first<{ id: string; email: string; full_name: string }>();
    if (fetchedUser) {
      userId = fetchedUser.id;
      userEmail = fetchedUser.email;
      userName = fetchedUser.full_name;
    }
  }

  // Sync organization membership role in D1
  await db
    .prepare(
      `INSERT INTO organization_members (id, org_id, user_id, role)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(org_id, user_id) DO UPDATE SET
         role = excluded.role,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
    )
    .bind(crypto.randomUUID(), orgId, userId, role)
    .run();

  return {
    clerkUserId: session.userId,
    clerkOrgId: session.orgId,
    userId,
    orgId,
    role,
    userEmail,
    userName,
    orgName,
  };
}

export function requireRole(
  ctx: AuthContext,
  allowedRoles: PortalRole[]
): void {
  if (!allowedRoles.includes(ctx.role)) {
    throw new AuthError(
      403,
      `Insufficient permissions. Required role: ${allowedRoles.join(" or ")}.`
    );
  }
}

export async function logActivity(
  db: D1Database,
  params: {
    orgId: string;
    actorUserId: string;
    action: string;
    entityType: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO activity_logs (id, org_id, actor_user_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      crypto.randomUUID(),
      params.orgId,
      params.actorUserId,
      params.action,
      params.entityType,
      params.entityId ?? null,
      params.metadata ? JSON.stringify(params.metadata) : null
    )
    .run();
}
