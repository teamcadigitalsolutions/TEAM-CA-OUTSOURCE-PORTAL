"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { CheckCircle2, FileUp, Sparkles } from "lucide-react";

interface LetterheadTemplate {
  id: string;
  name: string;
  lab_name: string | null;
  header_data_url: string | null;
  footer_data_url: string | null;
  leftside_data_url: string | null;
  watermark_data_url: string | null;
  header_height_pt: number;
  header_top_offset_pt: number;
  footer_height_pt: number;
  leftside_width_pt: number;
  watermark_opacity: number;
  show_page_numbers: number;
}

async function embedDataUrlImage(pdfDoc: PDFDocument, dataUrl: string) {
  const res = await fetch(dataUrl);
  const bytes = await res.arrayBuffer();
  if (dataUrl.startsWith("data:image/png")) {
    return pdfDoc.embedPng(bytes);
  }
  return pdfDoc.embedJpg(bytes);
}

function LetterheadToolInner() {
  const searchParams = useSearchParams();
  const initialTemplateId = searchParams.get("template") || "";

  const [templates, setTemplates] = useState<LetterheadTemplate[]>([]);
  const [selectedId, setSelectedId] = useState(initialTemplateId);
  const [files, setFiles] = useState<File[]>([]);
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/letterheads")
      .then((res) => (res.ok ? res.json() : { templates: [] }))
      .then((data: { templates?: LetterheadTemplate[] }) => {
        const list = data.templates ?? [];
        setTemplates(list);
        if (initialTemplateId && list.some((t) => t.id === initialTemplateId)) {
          setSelectedId(initialTemplateId);
        } else if (list.length > 0) {
          setSelectedId(list[0].id);
        }
      })
      .catch(() => {});
  }, [initialTemplateId]);

  const selectedTemplate = templates.find((t) => t.id === selectedId) ?? null;

  async function processPDFs() {
    if (!selectedTemplate) {
      setError("Please select a letterhead template first.");
      return;
    }
    if (files.length === 0) {
      setError("Please select at least one PDF file.");
      return;
    }

    setError(null);
    setProcessing(true);
    setStatusMsg("Processing PDFs...");

    try {
      const processedNames: string[] = [];

      for (const file of files) {
        const pdfBytes = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(pdfBytes);
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

        const headerImg = selectedTemplate.header_data_url
          ? await embedDataUrlImage(pdfDoc, selectedTemplate.header_data_url)
          : null;
        const footerImg = selectedTemplate.footer_data_url
          ? await embedDataUrlImage(pdfDoc, selectedTemplate.footer_data_url)
          : null;
        const leftsideImg = selectedTemplate.leftside_data_url
          ? await embedDataUrlImage(pdfDoc, selectedTemplate.leftside_data_url)
          : null;
        const watermarkImg = selectedTemplate.watermark_data_url
          ? await embedDataUrlImage(pdfDoc, selectedTemplate.watermark_data_url)
          : null;

        const pages = pdfDoc.getPages();
        const total = pages.length;

        pages.forEach((page, index) => {
          const { width, height } = page.getSize();

          if (leftsideImg) {
            page.drawImage(leftsideImg, {
              x: 0,
              y: 0,
              width: selectedTemplate.leftside_width_pt,
              height,
            });
          }

          if (headerImg) {
            page.drawImage(headerImg, {
              x: 0,
              y: height - selectedTemplate.header_top_offset_pt,
              width,
              height: selectedTemplate.header_height_pt,
            });
          }

          if (footerImg) {
            page.drawImage(footerImg, {
              x: 0,
              y: 0,
              width,
              height: selectedTemplate.footer_height_pt,
            });
          }

          if (watermarkImg) {
            const wmWidth = width * 0.55;
            const wmHeight =
              (watermarkImg.height / watermarkImg.width) * wmWidth;
            page.drawImage(watermarkImg, {
              x: (width - wmWidth) / 2,
              y: (height - wmHeight) / 2,
              width: wmWidth,
              height: wmHeight,
              opacity: selectedTemplate.watermark_opacity,
            });
          }

          if (selectedTemplate.show_page_numbers) {
            page.drawText(`Page ${index + 1} of ${total}`, {
              x: width - 110,
              y: selectedTemplate.footer_height_pt + 8,
              size: 9,
              font,
              color: rgb(0.25, 0.25, 0.25),
            });
          }
        });

        const outBytes = await pdfDoc.save();
        const blob = new Blob([new Uint8Array(outBytes)], {
          type: "application/pdf",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name.replace(/\.pdf$/i, "") + "_letterhead.pdf";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        processedNames.push(file.name);
      }

      await fetch("/api/letterheads/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateName: selectedTemplate.name,
          fileCount: processedNames.length,
          fileNames: processedNames,
        }),
      }).catch(() => {});

      setStatusMsg(
        `Processed ${processedNames.length} PDF(s) using "${selectedTemplate.name}" letterhead!`
      );
      setFiles([]);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to process PDF files."
      );
      setStatusMsg(null);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          PDF Letterhead Tool
        </h1>
        <p className="text-sm text-slate-600">
          Upload lab report PDFs and automatically apply your lab&apos;s
          header, footer, watermark, and page numbers.
        </p>
      </div>

      {templates.length === 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
          No letterhead templates configured yet for this organization.{" "}
          <Link href="/labs" className="font-semibold underline">
            Set up your Lab &amp; Letterhead Template →
          </Link>
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              1. Select Letterhead Template
            </label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} {t.lab_name ? `(${t.lab_name})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              2. Select Report PDF(s)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#0b78d0]/40 bg-blue-50/40 p-8 text-center transition hover:bg-blue-50">
              <FileUp className="h-8 w-8 text-[#0b78d0]" />
              <span className="mt-2 text-sm font-semibold text-[#0b78d0]">
                Click to choose PDF file(s)
              </span>
              <span className="mt-1 text-xs text-slate-500">
                {files.length > 0
                  ? `${files.length} file(s) selected: ${files.map((f) => f.name).join(", ")}`
                  : "Supports single or multiple PDF reports"}
              </span>
              <input
                type="file"
                accept="application/pdf"
                multiple
                className="hidden"
                onChange={(e) =>
                  setFiles(e.target.files ? Array.from(e.target.files) : [])
                }
              />
            </label>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {statusMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={processing || files.length === 0}
            onClick={processPDFs}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b78d0] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#004d8a] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {processing ? "Processing PDFs..." : "Apply Letterhead & Download"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function LetterheadToolPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading PDF tool...</div>}>
      <LetterheadToolInner />
    </Suspense>
  );
}
