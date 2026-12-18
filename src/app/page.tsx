import { Suspense } from "react";
import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { ArrowRight, Building2, FileLock2, FolderKanban, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b78d0] to-[#004d8a] text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white font-bold text-[#004d8a] shadow-md">
            TC
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">TeamCA</p>
            <p className="text-xs text-blue-100">DIGITAL SOLUTIONS</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Suspense fallback={null}>
            <Show when="signed-out">
              <Link
                href="/sign-in"
                className="rounded-lg bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-white/25"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#004d8a] shadow transition hover:bg-blue-50"
              >
                Get Started
              </Link>
            </Show>
            <Show when="signed-in">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#004d8a] shadow transition hover:bg-blue-50"
              >
                Open Portal <ArrowRight className="h-4 w-4" />
              </Link>
            </Show>
          </Suspense>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-medium backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5" /> Multi-Tenant B2B Client Portal
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
            Manage clients, projects, and secure documents in one place.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-blue-100 sm:text-lg">
            Built for TeamCA Digital Solutions and partner organizations with
            enterprise-grade authentication, strict tenant isolation, and fast
            global edge delivery.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#004d8a] shadow-lg transition hover:bg-blue-50"
                >
                  Sign In to Portal <ArrowRight className="h-4 w-4" />
                </Link>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#004d8a] shadow-lg transition hover:bg-blue-50"
                >
                  Go to Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              </Show>
            </Suspense>
          </div>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur">
            <Building2 className="h-7 w-7 text-blue-100" />
            <h2 className="mt-4 text-lg font-semibold">Organization Isolation</h2>
            <p className="mt-2 text-sm text-blue-100">
              Each client organization accesses only its own authorized projects,
              tasks, reports, and files.
            </p>
          </div>
          <div className="rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur">
            <FolderKanban className="h-7 w-7 text-blue-100" />
            <h2 className="mt-4 text-lg font-semibold">Projects &amp; Tasks</h2>
            <p className="mt-2 text-sm text-blue-100">
              Track project milestones, task status, deadlines, and team
              assignments in real time.
            </p>
          </div>
          <div className="rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur sm:col-span-2 lg:col-span-1">
            <FileLock2 className="h-7 w-7 text-blue-100" />
            <h2 className="mt-4 text-lg font-semibold">Encrypted R2 Vault</h2>
            <p className="mt-2 text-sm text-blue-100">
              Upload and download client documents, reports, and attachments
              with role-based access control.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
