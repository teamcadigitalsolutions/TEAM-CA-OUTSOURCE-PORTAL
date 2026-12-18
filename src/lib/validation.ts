import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError } from "./auth";

export const clientSchema = z.object({
  company_name: z.string().trim().min(2).max(160),
  contact_name: z.string().trim().min(2).max(120),
  contact_email: z.string().trim().email().max(180),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  billing_status: z
    .enum(["active", "trial", "past_due", "inactive"])
    .default("active"),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const employeeSchema = z.object({
  employee_code: z.string().trim().max(40).optional().nullable(),
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  job_title: z.string().trim().min(2).max(120),
  department: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  status: z.enum(["active", "on_leave", "inactive"]).default("active"),
  hired_at: z.string().trim().max(40).optional().nullable(),
});

export const projectSchema = z.object({
  client_id: z.string().trim().optional().nullable(),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(3000).optional().nullable(),
  status: z
    .enum(["planning", "active", "on_hold", "completed", "archived"])
    .default("active"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  start_date: z.string().trim().max(40).optional().nullable(),
  due_date: z.string().trim().max(40).optional().nullable(),
});

export const taskSchema = z.object({
  project_id: z.string().trim().min(1),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(3000).optional().nullable(),
  status: z.enum(["todo", "in_progress", "review", "done"]).default("todo"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  due_date: z.string().trim().max(40).optional().nullable(),
});

export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/plain",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/zip",
]);

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export function sanitizeFileName(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 120);
}

export function validateUploadFile(file: File): { ok: true } | { ok: false; error: string } {
  if (!file || file.size === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "File exceeds maximum allowed size of 25 MB." };
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: `Unsupported file type '${file.type || "unknown"}'. Allowed: PDF, Office docs, CSV, TXT, PNG, JPG, WEBP, GIF, ZIP.`,
    };
  }
  return { ok: true };
}

export function apiErrorResponse(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof z.ZodError) {
    return NextResponse.json(
      { error: "Validation failed", details: err.flatten().fieldErrors },
      { status: 400 }
    );
  }
  console.error("API Error:", err);
  return NextResponse.json(
    { error: "An unexpected internal error occurred." },
    { status: 500 }
  );
}
