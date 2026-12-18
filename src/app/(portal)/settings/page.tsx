"use client";

import { useState } from "react";
import { OrganizationProfile, UserProfile } from "@clerk/nextjs";

export default function SettingsPage() {
  const [tab, setTab] = useState<"profile" | "organization">("profile");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-600">
          Manage your user profile, security, and organization members.
        </p>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "profile"
              ? "bg-[#0b78d0] text-white"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          User Profile &amp; Security
        </button>
        <button
          type="button"
          onClick={() => setTab("organization")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            tab === "organization"
              ? "bg-[#0b78d0] text-white"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          Organization &amp; Members
        </button>
      </div>

      <div className="overflow-x-auto">
        {tab === "profile" ? (
          <UserProfile routing="hash" />
        ) : (
          <OrganizationProfile routing="hash" />
        )}
      </div>
    </div>
  );
}
