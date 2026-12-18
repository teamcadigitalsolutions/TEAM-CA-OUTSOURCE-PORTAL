"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  CheckSquare,
  FileText,
  FolderKanban,
  ArrowRight,
} from "lucide-react";

interface MeResponse {
  user: { name: string; email: string; role: string };
  organization: { name: string };
  stats: {
    clients: number;
    projects: number;
    openTasks: number;
    documents: number;
    unreadNotifications: number;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error || "Failed to load dashboard");
        }
        return res.json() as Promise<MeResponse>;
      })
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const cards = [
    {
      label: "Active Projects",
      value: data?.stats.projects ?? "—",
      icon: FolderKanban,
      href: "/projects",
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Open Tasks",
      value: data?.stats.openTasks ?? "—",
      icon: CheckSquare,
      href: "/projects",
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Clients",
      value: data?.stats.clients ?? "—",
      icon: Building2,
      href: "/clients",
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Documents",
      value: data?.stats.documents ?? "—",
      icon: FileText,
      href: "/documents",
      color: "text-purple-600 bg-purple-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome{data ? `, ${data.user.name}` : ""}
          </h1>
          <p className="text-sm text-slate-600">
            {data
              ? `${data.organization.name} • Role: ${data.user.role.toUpperCase()}`
              : "Loading organization workspace..."}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-xs">
          <Bell className="h-4 w-4 text-[#0b78d0]" />
          <span>{data?.stats.unreadNotifications ?? 0} unread notifications</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#0b78d0]/40 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-2.5 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0b78d0]" />
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {card.value}
              </p>
              <p className="text-sm text-slate-600">{card.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Quick Actions
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/projects"
            className="rounded-lg bg-[#0b78d0] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#004d8a]"
          >
            View Projects &amp; Tasks
          </Link>
          <Link
            href="/documents"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Upload Document
          </Link>
          <Link
            href="/settings"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Manage Profile &amp; Organization
          </Link>
        </div>
      </div>
    </div>
  );
}
