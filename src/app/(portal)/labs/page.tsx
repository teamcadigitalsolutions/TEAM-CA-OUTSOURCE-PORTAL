"use client";

import { useEffect, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";

interface LabRecord {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  logo_data_url: string | null;
  primary_color: string;
}

interface TemplateRecord {
  id: string;
  name: string;
  header_height_pt: number;
  header_top_offset_pt: number;
  footer_height_pt: number;
  show_page_numbers: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function LabsSetupPage() {
  const [labs, setLabs] = useState<LabRecord[]>([]);
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);

  // Lab form
  const [slug, setSlug] = useState("");
  const [labName, setLabName] = useState("");
  const [tagline, setTagline] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#0b78d0");
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);

  // Template form
  const [tplName, setTplName] = useState("");
  const [headerUrl, setHeaderUrl] = useState<string | null>(null);
  const [footerUrl, setFooterUrl] = useState<string | null>(null);
  const [leftUrl, setLeftUrl] = useState<string | null>(null);
  const [watermarkUrl, setWatermarkUrl] = useState<string | null>(null);
  const [headerHeight, setHeaderHeight] = useState(90);
  const [headerOffset, setHeaderOffset] = useState(86);
  const [footerHeight, setFooterHeight] = useState(42);
  const [showPageNums, setShowPageNums] = useState(true);

  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    const [lRes, tRes] = await Promise.all([
      fetch("/api/labs"),
      fetch("/api/letterheads"),
    ]);
    if (lRes.ok) {
      const lJson = (await lRes.json()) as { labs: LabRecord[] };
      setLabs(lJson.labs);
      if (lJson.labs[0]) {
        setSlug(lJson.labs[0].slug);
        setLabName(lJson.labs[0].name);
        setTagline(lJson.labs[0].tagline || "");
        setPrimaryColor(lJson.labs[0].primary_color || "#0b78d0");
      }
    }
    if (tRes.ok) {
      const tJson = (await tRes.json()) as { templates: TemplateRecord[] };
      setTemplates(tJson.templates);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveLab(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const res = await fetch("/api/labs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        name: labName,
        tagline: tagline || null,
        primary_color: primaryColor,
        logo_data_url: logoDataUrl,
      }),
    });
    if (!res.ok) {
      const b = (await res.json().catch(() => ({}))) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      const detailMsg = b.details
        ? Object.values(b.details).flat().join(" ")
        : "";
      setError(detailMsg || b.error || "Failed to save lab");
      return;
    }
    setMsg(`Lab saved! Branded login URL: https://clientportal.teamca.in/${slug}`);
    await loadAll();
  }

  async function saveTemplate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const res = await fetch("/api/letterheads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lab_id: labs[0]?.id ?? null,
        name: tplName,
        header_data_url: headerUrl,
        footer_data_url: footerUrl,
        leftside_data_url: leftUrl,
        watermark_data_url: watermarkUrl,
        header_height_pt: headerHeight,
        header_top_offset_pt: headerOffset,
        footer_height_pt: footerHeight,
        show_page_numbers: showPageNums,
      }),
    });
    if (!res.ok) {
      const b = (await res.json().catch(() => ({}))) as { error?: string };
      setError(b.error || "Failed to save letterhead template");
      return;
    }
    setTplName("");
    setHeaderUrl(null);
    setFooterUrl(null);
    setLeftUrl(null);
    setWatermarkUrl(null);
    setMsg("Letterhead template saved!");
    await loadAll();
  }

  async function deleteTemplate(id: string) {
    await fetch(`/api/letterheads?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAll();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Labs &amp; Letterhead Setup
        </h1>
        <p className="text-sm text-slate-600">
          Configure this organization&apos;s branded login URL and PDF
          letterhead templates.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {msg}
        </div>
      )}

      {/* Lab Brand & Custom Login URL */}
      <form
        onSubmit={saveLab}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h2 className="font-semibold text-slate-900">
          1. Lab Branding &amp; Login URL
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Lab URL Slug (e.g. adhya → clientportal.teamca.in/adhya)
            </label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              placeholder="adhya"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Lab Display Name
            </label>
            <input
              required
              value={labName}
              onChange={(e) => setLabName(e.target.value)}
              placeholder="Adhya Diagnostics"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tagline (optional)
            </label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Precision Diagnostics & Care"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Lab Logo (PNG/JPG)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setLogoDataUrl(await readFileAsDataUrl(f));
                }}
                className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Brand Color
              </label>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-14 cursor-pointer rounded border border-slate-200"
              />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-[#0b78d0] px-4 py-2 text-sm font-medium text-white hover:bg-[#004d8a]"
          >
            Save Lab Branding
          </button>
          {labs[0] && (
            <button
              type="button"
              onClick={() =>
                navigator.clipboard.writeText(
                  `https://clientportal.teamca.in/${labs[0].slug}`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Login URL: clientportal.teamca.in/{labs[0].slug}
            </button>
          )}
        </div>
      </form>

      {/* Add Letterhead Template */}
      <form
        onSubmit={saveTemplate}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h2 className="font-semibold text-slate-900">
          2. Add PDF Letterhead Template (e.g. Lalpath, Metropolis, Manipal)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <input
            required
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
            placeholder="Template Name (e.g. Lalpath)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Header Image (JPG/PNG)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setHeaderUrl(await readFileAsDataUrl(f));
              }}
              className="w-full text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Footer Image (JPG/PNG)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setFooterUrl(await readFileAsDataUrl(f));
              }}
              className="w-full text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Left Strip Image (optional)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setLeftUrl(await readFileAsDataUrl(f));
              }}
              className="w-full text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Watermark Image (optional)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setWatermarkUrl(await readFileAsDataUrl(f));
              }}
              className="w-full text-xs"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <input
              id="pageNums"
              type="checkbox"
              checked={showPageNums}
              onChange={(e) => setShowPageNums(e.target.checked)}
            />
            <label htmlFor="pageNums">Draw &quot;Page X of Y&quot;</label>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Header Height (pt)
            </label>
            <input
              type="number"
              value={headerHeight}
              onChange={(e) => setHeaderHeight(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Header Top Offset (pt)
            </label>
            <input
              type="number"
              value={headerOffset}
              onChange={(e) => setHeaderOffset(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Footer Height (pt)
            </label>
            <input
              type="number"
              value={footerHeight}
              onChange={(e) => setFooterHeight(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-[#0b78d0] px-4 py-2 text-sm font-medium text-white hover:bg-[#004d8a]"
        >
          <Plus className="h-4 w-4" /> Save Letterhead Template
        </button>
      </form>

      {/* Existing Templates */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 font-semibold text-slate-900">
          Configured Templates ({templates.length})
        </h2>
        <div className="space-y-2.5">
          {templates.length === 0 ? (
            <p className="text-sm text-slate-500">No templates added yet.</p>
          ) : (
            templates.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">
                    Header: {t.header_height_pt}pt • Footer:{" "}
                    {t.footer_height_pt}pt
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTemplate(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
