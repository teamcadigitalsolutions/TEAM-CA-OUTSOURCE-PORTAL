"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Show, SignIn } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";

interface PublicLab {
  slug: string;
  name: string;
  tagline: string | null;
  logo_data_url: string | null;
  primary_color: string;
}

export default function LabLoginPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "").toLowerCase();

  const [lab, setLab] = useState<PublicLab | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(`/api/labs/public/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = (await res.json()) as { lab: PublicLab };
        setLab(data.lab);
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#0b78d0] to-[#004d8a] p-6 text-white text-center">
        <h1 className="text-2xl font-bold">Lab Portal Not Found</h1>
        <p className="mt-2 text-sm text-blue-100">
          No active lab is registered under <code>/{slug}</code>.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#004d8a]"
        >
          Back to TeamCA Portal
        </Link>
      </div>
    );
  }

  const brandColor = lab?.primary_color || "#0b78d0";

  return (
    <div
      className="flex min-h-screen items-center justify-center p-4"
      style={{
        background: `linear-gradient(135deg, ${brandColor} 0%, #004d8a 100%)`,
      }}
    >
      <div className="flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-white/15 shadow-2xl backdrop-blur-lg md:flex-row">
        {/* Left Lab Branding Panel (mirrors TeamCA legacy index.html style) */}
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-white">
          {lab?.logo_data_url ? (
            <img
              src={lab.logo_data_url}
              alt={lab.name}
              className="mb-5 h-24 w-24 rounded-2xl bg-white object-contain p-2 shadow-lg"
            />
          ) : (
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-[#004d8a] shadow-lg">
              {lab ? lab.name.slice(0, 2).toUpperCase() : "TC"}
            </div>
          )}
          <h1 className="text-2xl font-bold tracking-tight">
            {lab ? lab.name : "Loading Lab Portal..."}
          </h1>
          <p className="mt-2 max-w-xs text-sm text-blue-100">
            {lab?.tagline ||
              "Powered by TeamCA Digital Solutions — Secure PDF Letterhead & Client Portal."}
          </p>
        </div>

        {/* Right Sign-In Panel */}
        <div className="flex flex-1 flex-col items-center justify-center bg-white/95 p-6 sm:p-8">
          <Show when="signed-out">
            <SignIn
              routing="hash"
              fallbackRedirectUrl="/letterhead"
              appearance={{
                elements: {
                  card: "shadow-none border-0 bg-transparent",
                },
              }}
            />
          </Show>
          <Show when="signed-in">
            <div className="text-center space-y-4 py-8">
              <h2 className="text-xl font-bold text-slate-900">
                Welcome to {lab?.name || "TeamCA Portal"}
              </h2>
              <p className="text-sm text-slate-600">
                You are already signed in. Open your PDF Letterhead Tool or
                Dashboard below.
              </p>
              <div className="flex flex-col gap-2.5">
                <Link
                  href="/letterhead"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b78d0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004d8a]"
                >
                  Open Letterhead PDF Tool <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Go to Dashboard
                </Link>
              </div>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}
