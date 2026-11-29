"use client";

import { useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  FileType2,
  Image as ImageIcon,
  Mail,
  Sparkles,
  Download,
  Eye,
  Upload,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowRight,
  GitPullRequest,
  X,
} from "lucide-react";
import { RfxDocument, VendorSubmission } from "@/lib/types";
import { getPresetsForDataset } from "@/lib/vendor-presets";
import { SourcePreviewModal } from "@/components/SourcePreviewModal";

interface Props {
  rfx: RfxDocument;
  vendors: VendorSubmission[];
  onVendorUpdated: (updated: VendorSubmission) => void;
  onAddCustomVendor: (added: VendorSubmission) => void;
  onLoadReferenceSnapshot: () => void;
  onContinueToMatrix: () => void;
}

function FormatIcon({ format }: { format: VendorSubmission["format"] }) {
  switch (format) {
    case "xlsx":
      return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
    case "pdf":
      return <FileText className="h-5 w-5 text-red-600" />;
    case "docx":
      return <FileType2 className="h-5 w-5 text-blue-600" />;
    case "jpg":
      return <ImageIcon className="h-5 w-5 text-purple-600" />;
    case "email":
      return <Mail className="h-5 w-5 text-amber-600" />;
  }
}

export function IngestionStage({
  rfx,
  vendors,
  onVendorUpdated,
  onAddCustomVendor,
  onLoadReferenceSnapshot,
  onContinueToMatrix,
}: Props) {
  const [extractingIds, setExtractingIds] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewVendor, setPreviewVendor] = useState<VendorSubmission | null>(null);
  const [reviseVendor, setReviseVendor] = useState<VendorSubmission | null>(null);
  const [revisionText, setRevisionText] = useState("");
  const [revising, setRevising] = useState(false);
  const [customUploading, setCustomUploading] = useState(false);

  const datasetPresets = getPresetsForDataset(rfx.datasetId ?? "ithw");
  const extractedCount = vendors.filter((v) => v.extractionMeta.mode !== "not_extracted").length;
  const anyExtracting = Object.values(extractingIds).some(Boolean);

  async function extractSingleVendor(vendorId: string) {
    setExtractingIds((prev) => ({ ...prev, [vendorId]: true }));
    setErrors((prev) => ({ ...prev, [vendorId]: "" }));
    try {
      const res = await fetch("/api/extract-vendor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId, datasetId: rfx.datasetId ?? "ithw", rfx }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Extraction failed");
      }
      onVendorUpdated(data.vendor as VendorSubmission);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [vendorId]: err instanceof Error ? err.message : "Extraction error",
      }));
    } finally {
      setExtractingIds((prev) => ({ ...prev, [vendorId]: false }));
    }
  }

  async function extractAllVendors() {
    const presetIds = vendors
      .filter((v) => datasetPresets.some((p) => p.vendorId === v.vendorId))
      .map((v) => v.vendorId);
    // Run max 2 at a time to avoid concurrent Gemini rate-limit spikes
    for (let i = 0; i < presetIds.length; i += 2) {
      const batch = presetIds.slice(i, i + 2);
      await Promise.all(batch.map((id) => extractSingleVendor(id)));
    }
  }

  async function handleCustomUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("vendorId", `V${vendors.length + 1}`);
      form.append("vendorName", file.name.replace(/\.[^.]+$/, ""));
      form.append("rfx", JSON.stringify(rfx));
      const res = await fetch("/api/extract-vendor", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Custom file extraction failed");
      }
      onAddCustomVendor(data.vendor as VendorSubmission);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload extraction failed");
    } finally {
      setCustomUploading(false);
      e.target.value = "";
    }
  }

  function openSourcePreview(v: VendorSubmission) {
    setPreviewVendor(v);
  }

  async function submitRevision() {
    if (!reviseVendor || !revisionText.trim()) return;
    setRevising(true);
    try {
      const res = await fetch("/api/revise-vendor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendor: reviseVendor, rfx, revisionText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Revision failed");
      onVendorUpdated(data.vendor as VendorSubmission);
      setReviseVendor(null);
      setRevisionText("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to apply revision");
    } finally {
      setRevising(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Action Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Vendor Response Inbox ({vendors.length} Submissions Received)
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            No vendor used a template. Run real <strong>Gemini 2.5 Flash</strong> multimodal extraction across Excel, PDF footnotes, Word prose, angled JPG rate cards, and plain-text email.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={extractAllVendors}
            disabled={anyExtracting}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
          >
            {anyExtracting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-orange-400" />
            )}
            {anyExtracting ? "Extracting via Gemini..." : "Run Live Gemini Extraction (All 5)"}
          </button>

          {extractedCount < 5 && (
            <button
              type="button"
              onClick={onLoadReferenceSnapshot}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              title="Instant baseline load (use Run Live Gemini Extraction above for real AI run)"
            >
              Load Instant Snapshot
            </button>
          )}

          {extractedCount > 0 && (
            <button
              type="button"
              onClick={onContinueToMatrix}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700"
            >
              Compare Matrix ({extractedCount}/{vendors.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Vendor Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {vendors.map((v) => {
          const preset = datasetPresets.find((p) => p.vendorId === v.vendorId);
          const isExtracting = !!extractingIds[v.vendorId];
          const err = errors[v.vendorId];
          const quotedCount = Object.values(v.cells).filter((c) => c.status !== "missing").length;
          const isDone = v.extractionMeta.mode !== "not_extracted";

          return (
            <div
              key={v.vendorId}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-100 bg-slate-50">
                      <FormatIcon format={v.format} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{v.vendorName}</h3>
                      <p className="text-[11px] text-slate-500">
                        {v.channel} · {v.city}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      v.qualityCleared
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    Q: {v.questionnaireScore}/100
                  </span>
                </div>

                {preset && (
                  <div className="mt-3 inline-block rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800">
                    Edge Case: {preset.uglyEdgeTag}
                  </div>
                )}

                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{v.rawSummaryNote}</p>

                {isDone && (
                  <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-[11px]">
                    <div className="flex items-center justify-between font-medium text-slate-800">
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {v.extractionMeta.mode === "live_gemini"
                          ? `Gemini Extracted (${((v.extractionMeta.durationMs ?? 0) / 1000).toFixed(1)}s)`
                          : "Snapshot Loaded"}
                      </span>
                      <span>
                        Coverage: <strong>{quotedCount}/30</strong>
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-slate-600">
                      <div>
                        <strong>Currency:</strong> {v.commercialTermsExtracted.currencyQuoted}
                      </div>
                      <div>
                        <strong>Freight:</strong> {v.commercialTermsExtracted.freightClause}
                      </div>
                      {v.commercialTermsExtracted.rebateClause !== "None" && (
                        <div className="text-blue-700">
                          <strong>Rebate:</strong> {v.commercialTermsExtracted.rebateClause}
                        </div>
                      )}
                    </div>
                    {v.extractionMeta.warnings.length > 0 && (
                      <div className="mt-1.5 rounded bg-amber-50/80 px-2 py-1 text-amber-900">
                        {v.extractionMeta.warnings[0]}
                      </div>
                    )}
                  </div>
                )}

                {err && (
                  <div className="mt-2 flex items-center gap-1.5 rounded bg-red-50 p-2 text-xs text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{err}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  {v.filePath && (
                    <>
                      <a
                        href={v.filePath}
                        download={v.fileName}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3 w-3" />
                        {v.format.toUpperCase()}
                      </a>
                      {(v.format === "jpg" || v.format === "pdf" || v.format === "email") && (
                        <button
                          type="button"
                          onClick={() => openSourcePreview(v)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect
                        </button>
                      )}
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {isDone && (
                    <button
                      type="button"
                      onClick={() => {
                        setReviseVendor(v);
                        setRevisionText(
                          rfx.datasetId === "packaging"
                            ? "Per our call, reduce SKU-01 by ₹2.50/box and SKU-03 by ₹1.50/box; all other lines unchanged."
                            : "Per our BAFO call, reduce SKU-01 by ₹2,500/unit and SKU-09 by ₹500/unit; all other lines unchanged."
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 px-2 py-1 text-[11px] font-medium text-purple-800 hover:bg-purple-100"
                    >
                      <GitPullRequest className="h-3 w-3" />
                      v{(v.revisionVersion ?? 1) + 1} Revise
                    </button>
                  )}
                  {preset && (
                    <button
                      type="button"
                      onClick={() => extractSingleVendor(v.vendorId)}
                      disabled={isExtracting}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {isExtracting ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Parsing...
                        </>
                      ) : isDone ? (
                        "Re-run Gemini"
                      ) : (
                        "Extract Live"
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Live Custom File Dropzone */}
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-orange-400 hover:bg-orange-50/30">
          {customUploading ? (
            <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
          ) : (
            <Upload className="h-7 w-7 text-slate-400" />
          )}
          <span className="mt-2 text-xs font-semibold text-slate-800">
            {customUploading ? "Extracting Custom Quote via Gemini..." : "Test Live Upload (6th Vendor)"}
          </span>
          <span className="mt-1 text-[11px] text-slate-500">
            Drop any messy .xlsx, .pdf, .docx, .jpg, or .txt quote
          </span>
          <input
            type="file"
            accept=".xlsx,.pdf,.docx,.jpg,.jpeg,.png,.txt,.csv"
            onChange={handleCustomUpload}
            disabled={customUploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Source Preview Modal */}
      <SourcePreviewModal vendor={previewVendor} onClose={() => setPreviewVendor(null)} />

      {/* Mid-RFx Revision (v1 -> v2) Modal */}
      {reviseVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Apply Mid-RFx Quote Revision (v{reviseVendor.revisionVersion ?? 1} → v{(reviseVendor.revisionVersion ?? 1) + 1})
                </h3>
                <p className="text-xs text-slate-500">{reviseVendor.vendorName}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviseVendor(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Paste a Day-7 follow-up email or BAFO message. Gemini parses only the revised SKUs, merges onto v{reviseVendor.revisionVersion ?? 1}, and logs the price delta in the audit trail.
            </p>
            <textarea
              rows={4}
              value={revisionText}
              onChange={(e) => setRevisionText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviseVendor(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitRevision}
                disabled={revising || !revisionText.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-purple-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
              >
                {revising ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {revising ? "Parsing Revision..." : "Merge Revision via Gemini"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
