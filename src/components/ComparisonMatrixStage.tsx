"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  SlidersHorizontal,
  ShieldCheck,
  Table2,
  X,
  FileSearch,
  Edit3,
  Check,
  Eye,
  Download,
  Inbox,
} from "lucide-react";
import { SourcePreviewModal } from "@/components/SourcePreviewModal";
import {
  computeVendorMetrics,
  formatInrCompact,
  getBaseUnitPrice,
  getEffectiveUnitPrice,
} from "@/lib/deterministic-engine";
import {
  CellTrustStatus,
  NormalizedQuoteCell,
  RfxDocument,
  SubCategory,
  VendorSubmission,
} from "@/lib/types";

interface Props {
  rfx: RfxDocument;
  vendors: VendorSubmission[];
  includeWorkingCapital: boolean;
  includeCustomsDuty: boolean;
  onToggleWorkingCapital: () => void;
  onToggleCustomsDuty: () => void;
  onFxRateChange: (newUsdInr: number) => void;
  onCellOverride: (
    vendorId: string,
    skuId: string,
    overridePriceInr: number | null,
    humanApproved: boolean
  ) => void;
  onContinueToAnalyst: () => void;
  onGoToInbox?: () => void;
}

function StatusBadge({ cell }: { cell: NormalizedQuoteCell | undefined }) {
  if (!cell || cell.status === "missing") {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
        Missing
      </span>
    );
  }
  if (cell.overriddenPriceInr != null || cell.humanApproved) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">
        <Check className="h-2.5 w-2.5" />
        Approved
      </span>
    );
  }
  const map: Record<CellTrustStatus, { label: string; cls: string }> = {
    verified: { label: "Verified", cls: "bg-emerald-50 text-emerald-700" },
    converted: { label: "Converted", cls: "bg-blue-50 text-blue-700" },
    assumed: { label: "Assumed", cls: "bg-amber-50 text-amber-800" },
    needs_review: { label: "Review", cls: "bg-orange-50 text-orange-800" },
    missing: { label: "Missing", cls: "bg-red-50 text-red-700" },
  };
  const cfg = map[cell.status];
  return (
    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function ComparisonMatrixStage({
  rfx,
  vendors,
  includeWorkingCapital,
  includeCustomsDuty,
  onToggleWorkingCapital,
  onToggleCustomsDuty,
  onFxRateChange,
  onCellOverride,
  onContinueToAnalyst,
  onGoToInbox,
}: Props) {
  const costFlags = useMemo(
    () => ({ includeWorkingCapital, includeCustomsDuty }),
    [includeWorkingCapital, includeCustomsDuty]
  );
  const [priceBasis, setPriceBasis] = useState<"landed" | "exworks">("landed");
  const [onlyCleared, setOnlyCleared] = useState(false);
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [subCategory, setSubCategory] = useState<SubCategory | "ALL">("ALL");
  const [activeSubTab, setActiveSubTab] = useState<"matrix" | "questionnaire">("matrix");
  const [inspected, setInspected] = useState<{ vendorId: string; skuId: string } | null>(null);
  const [previewDocVendor, setPreviewDocVendor] = useState<VendorSubmission | null>(null);
  const [overrideInput, setOverrideInput] = useState<string>("");

  const subCategories = useMemo(
    () => Array.from(new Set(rfx.lineItems.map((i) => i.subCategory))),
    [rfx.lineItems]
  );

  const metrics = useMemo(
    () => vendors.map((v) => computeVendorMetrics(v, rfx, costFlags)),
    [vendors, rfx, costFlags]
  );

  const visibleVendors = useMemo(
    () => (onlyCleared ? vendors.filter((v) => v.qualityCleared) : vendors),
    [vendors, onlyCleared]
  );

  const filteredItems = useMemo(() => {
    return rfx.lineItems.filter((item) => {
      if (subCategory !== "ALL" && item.subCategory !== subCategory) return false;
      if (onlyFlagged) {
        return visibleVendors.some((v) => {
          const c = v.cells[item.id];
          return (
            !c ||
            c.status === "assumed" ||
            c.status === "converted" ||
            c.status === "needs_review" ||
            c.status === "missing"
          );
        });
      }
      return true;
    });
  }, [rfx.lineItems, subCategory, onlyFlagged, visibleVendors]);

  const inspectedVendor = inspected
    ? vendors.find((v) => v.vendorId === inspected.vendorId) ?? null
    : null;
  const inspectedItem = inspected
    ? rfx.lineItems.find((i) => i.id === inspected.skuId) ?? null
    : null;
  const inspectedCell =
    inspectedVendor && inspectedItem ? inspectedVendor.cells[inspectedItem.id] : undefined;

  const openInspector = (vendorId: string, skuId: string) => {
    const v = vendors.find((x) => x.vendorId === vendorId);
    const c = v?.cells[skuId];
    const current = getEffectiveUnitPrice(c, v, rfx, costFlags);
    setOverrideInput(current != null ? current.toFixed(2) : "");
    setInspected({ vendorId, skuId });
  };

  const extractedCount = useMemo(
    () => vendors.filter((v) => v.extractionMeta.mode !== "not_extracted").length,
    [vendors]
  );

  const trustSummary = useMemo(() => {
    let converted = 0;
    let assumed = 0;
    let missing = 0;
    let approved = 0;
    for (const m of metrics) {
      converted += m.trustCounts.converted;
      assumed += m.trustCounts.assumed + m.trustCounts.needs_review;
      missing += m.trustCounts.missing;
    }
    for (const v of vendors) {
      for (const c of Object.values(v.cells)) {
        if (c.humanApproved || c.overriddenPriceInr != null) approved += 1;
      }
    }
    return { converted, assumed, missing, approved };
  }, [metrics, vendors]);

  if (extractedCount === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Inbox className="mx-auto h-10 w-10 text-slate-400" />
        <h3 className="mt-3 text-base font-semibold text-slate-900">
          No Vendor Quotes Extracted Yet
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
          Go to Stage 2 (Messy Vendor Inbox) and run live Gemini extraction across the 5 vendor files (Excel, PDF, Word, angled JPG, and email) to populate this normalized comparison matrix.
        </p>
        {onGoToInbox && (
          <button
            type="button"
            onClick={onGoToInbox}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
          >
            Open Vendor Inbox
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Trust & Review Queue Callout */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-amber-950">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Trust &amp; Edge-Case Summary:
          </span>
          <span>
            <strong>{trustSummary.assumed}</strong> Assumed / Needs Review
          </span>
          <span>·</span>
          <span>
            <strong>{trustSummary.converted}</strong> FX/UOM/Footnote Converted
          </span>
          <span>·</span>
          <span>
            <strong>{trustSummary.missing}</strong> Missing Lines (Imputed)
          </span>
          {trustSummary.approved > 0 && (
            <>
              <span>·</span>
              <span className="text-purple-800">
                <strong>{trustSummary.approved}</strong> Human Approved
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOnlyFlagged((prev) => !prev)}
          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
            onlyFlagged
              ? "bg-amber-800 text-white"
              : "border border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
          }`}
        >
          {onlyFlagged ? "Showing Flagged Rows Only" : "Filter Flagged / Assumed Rows"}
        </button>
      </div>

      {/* Executive Vendor Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.map((m) => {
          const vendorObj = vendors.find((v) => v.vendorId === m.vendorId)!;
          return (
          <div
            key={m.vendorId}
            className={`rounded-xl border p-3.5 shadow-sm ${
              m.qualityCleared
                ? "border-slate-200 bg-white"
                : "border-red-200 bg-red-50/30"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-900">{m.shortName}</div>
                <div className="text-[11px] uppercase text-slate-500">{m.format}</div>
              </div>
              {m.qualityCleared ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  {m.qualityScore}/100
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                  <XCircle className="h-3 w-3" />
                  {m.qualityScore}/100 FAIL
                </span>
              )}
            </div>

            <div className="mt-2.5 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Imputed 30-SKU Total</span>
                <span className="font-semibold text-slate-900">
                  {formatInrCompact(m.imputedFullBasketSpendInr)}
                </span>
              </div>
              {m.coveredSkus < m.totalSkus && (
                <div className="flex justify-between text-[11px] text-amber-700">
                  <span>Quoted ({m.coveredSkus}/30 only)</span>
                  <span>{formatInrCompact(m.effectiveQuotedSpendInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">vs FY25 Baseline</span>
                <span
                  className={
                    m.savingsVsFullBaselinePct >= 0
                      ? "font-semibold text-emerald-700"
                      : "font-semibold text-red-700"
                  }
                >
                  {m.savingsVsFullBaselinePct >= 0 ? "-" : "+"}
                  {Math.abs(m.savingsVsFullBaselinePct).toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1 border-t border-slate-100 pt-2 text-[10px]">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                {m.coveredSkus}/{m.totalSkus} lines
              </span>
              {m.trustCounts.converted > 0 && (
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">
                  {m.trustCounts.converted} conv
                </span>
              )}
              {m.trustCounts.assumed > 0 && (
                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">
                  {m.trustCounts.assumed} assumed
                </span>
              )}
              {m.trustCounts.missing > 0 && (
                <span className="rounded bg-red-50 px-1.5 py-0.5 text-red-700">
                  {m.trustCounts.missing} missing
                </span>
              )}
            </div>

            {vendorObj.filePath && (
              <div className="mt-2 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewDocVendor(vendorObj)}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Eye className="h-2.5 w-2.5" />
                  View Doc
                </button>
                <a
                  href={vendorObj.filePath}
                  download={vendorObj.fileName}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Download className="h-2.5 w-2.5" />
                  {vendorObj.format.toUpperCase()}
                </a>
              </div>
            )}
          </div>
          );
        })}
      </div>

      {/* Toolbar & Sub-tabs */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab("matrix")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                activeSubTab === "matrix"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Side-by-Side Matrix (30 SKUs)
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("questionnaire")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                activeSubTab === "questionnaire"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Quality Scorecard &amp; Knockouts
            </button>
          </div>

          <button
            type="button"
            onClick={onContinueToAnalyst}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700"
          >
            Interrogate with Analyst Co-pilot
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {activeSubTab === "matrix" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Controls:
                </span>
                <select
                  value={priceBasis}
                  onChange={(e) => setPriceBasis(e.target.value as "landed" | "exworks")}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs"
                >
                  <option value="landed">Effective Landed INR (Freight + Rebate + Tooling)</option>
                  <option value="exworks">Ex-Works Normalized INR</option>
                </select>

                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value as SubCategory | "ALL")}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs"
                >
                  <option value="ALL">All Sub-Categories ({rfx.lineItems.length})</option>
                  {subCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1">
                  <input
                    type="checkbox"
                    checked={onlyCleared}
                    onChange={(e) => setOnlyCleared(e.target.checked)}
                  />
                  <span>Quality-Cleared Only</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1">
                  <input
                    type="checkbox"
                    checked={onlyFlagged}
                    onChange={(e) => setOnlyFlagged(e.target.checked)}
                  />
                  <span>Assumed / Converted / Missing</span>
                </label>

                <label
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1"
                  title="Applies 10% p.a. cost of capital penalty for Net 15 Advance / 50% LC vs Net 45"
                >
                  <input
                    type="checkbox"
                    checked={includeWorkingCapital}
                    onChange={onToggleWorkingCapital}
                  />
                  <span>Working Capital (10% WACC)</span>
                </label>

                <label
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1"
                  title="Adds +7.5% Basic Customs Duty to CIF USD overseas import quotes"
                >
                  <input
                    type="checkbox"
                    checked={includeCustomsDuty}
                    onChange={onToggleCustomsDuty}
                  />
                  <span>Import Duty (+7.5% BCD)</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500">USD/INR FX:</span>
                <input
                  type="number"
                  step="0.5"
                  value={rfx.fxAssumptions.USD_TO_INR}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (Number.isFinite(val) && val > 10) onFxRateChange(val);
                  }}
                  className="w-16 rounded border border-slate-200 bg-white px-2 py-0.5 text-right font-mono text-xs"
                />
                <span className="text-[11px] text-slate-500">
                  (Click any cell for source provenance)
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5">SKU / Item</th>
                    <th className="px-3 py-2.5">UOM &amp; Qty</th>
                    <th className="px-3 py-2.5 text-right">FY25 Base</th>
                    {visibleVendors.map((v) => (
                      <th key={v.vendorId} className="min-w-[140px] px-3 py-2.5 text-right">
                        <div className="font-semibold text-slate-800">{v.shortName}</div>
                        <div
                          className={`text-[10px] normal-case ${
                            v.qualityCleared ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {v.qualityCleared
                            ? `Quality ${v.questionnaireScore}/100`
                            : `FAIL (${v.questionnaireScore}/100)`}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => {
                    const qualifiedPrices = visibleVendors
                      .filter((v) => v.qualityCleared)
                      .map((v) =>
                        priceBasis === "landed"
                          ? getEffectiveUnitPrice(v.cells[item.id], v, rfx, costFlags)
                          : getBaseUnitPrice(v.cells[item.id])
                      )
                      .filter((p): p is number => p != null);
                    const lowestQualified =
                      qualifiedPrices.length > 0 ? Math.min(...qualifiedPrices) : null;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="sticky left-0 z-10 bg-white px-3 py-2.5 border-r border-slate-100">
                          <div className="font-mono text-[11px] font-semibold text-slate-700">
                            {item.id}
                          </div>
                          <div className="max-w-[220px] truncate font-medium text-slate-900" title={item.name}>
                            {item.name}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                          <div>{item.standardUom}</div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {item.annualQty.toLocaleString("en-IN")}/yr
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-600">
                          ₹{item.lastYearRateInr.toFixed(2)}
                        </td>
                        {visibleVendors.map((v) => {
                          const cell = v.cells[item.id];
                          const val =
                            priceBasis === "landed"
                              ? getEffectiveUnitPrice(cell, v, rfx, costFlags)
                              : getBaseUnitPrice(cell);
                          const isWinner =
                            v.qualityCleared && val != null && lowestQualified === val;

                          return (
                            <td
                              key={v.vendorId}
                              onClick={() => openInspector(v.vendorId, item.id)}
                              className={`cursor-pointer px-3 py-2 text-right transition hover:bg-orange-50/60 ${
                                isWinner ? "bg-emerald-50/60" : ""
                              }`}
                            >
                              <div className="flex flex-col items-end gap-0.5">
                                <span
                                  className={`font-mono text-xs font-semibold ${
                                    val == null
                                      ? "text-red-600"
                                      : isWinner
                                        ? "text-emerald-800"
                                        : "text-slate-900"
                                  }`}
                                >
                                  {val != null ? `₹${val.toLocaleString("en-IN")}` : "NOT QUOTED"}
                                </span>
                                <div className="flex flex-wrap justify-end gap-1">
                                  {cell?.specMismatchNote && (
                                    <span className="rounded bg-rose-100 px-1 py-0.5 text-[9px] font-semibold text-rose-800">
                                      Spec Drift
                                    </span>
                                  )}
                                  {cell?.outlierVariancePct != null && (
                                    <span className="rounded bg-orange-100 px-1 py-0.5 text-[9px] font-semibold text-orange-800">
                                      {cell.outlierVariancePct > 0 ? "+" : ""}
                                      {cell.outlierVariancePct}%
                                    </span>
                                  )}
                                  <StatusBadge cell={cell} />
                                </div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeSubTab === "questionnaire" && (
          <div className="overflow-x-auto p-4">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Criterion</th>
                  <th className="px-3 py-2.5">Wt</th>
                  {vendors.map((v) => (
                    <th key={v.vendorId} className="px-3 py-2.5">
                      <div>{v.shortName}</div>
                      <div
                        className={`text-[10px] ${
                          v.qualityCleared ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {v.questionnaireScore}/100 ({v.qualityCleared ? "PASS" : "KNOCKOUT FAIL"})
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rfx.questionnaire.map((q) => (
                  <tr key={q.id}>
                    <td className="px-3 py-2.5 max-w-[260px]">
                      <div className="font-semibold text-slate-900">
                        {q.id}: {q.question}
                      </div>
                      {q.mandatoryKnockout && (
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Mandatory Knockout
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{q.weight}%</td>
                    {vendors.map((v) => {
                      const resp = v.questionnaireResponses.find((r) => r.questionId === q.id);
                      return (
                        <td key={v.vendorId} className="px-3 py-2.5 align-top">
                          {resp ? (
                            <div>
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  resp.passed
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {resp.passed ? `Pass (${resp.score}/${q.weight})` : `Fail (${resp.score}/${q.weight})`}
                              </span>
                              <div className="mt-1 text-[11px] text-slate-700">{resp.answer}</div>
                              <div className="text-[10px] text-slate-400">{resp.evidenceNote}</div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">Extracted via AI</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Shared Attached Document Preview Modal */}
      <SourcePreviewModal
        vendor={previewDocVendor}
        onClose={() => setPreviewDocVendor(null)}
      />

      {/* Right Slide-Over: Cell Provenance & Trust Drawer */}
      {inspected && inspectedVendor && inspectedItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-orange-600" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Cell Provenance &amp; Audit Trail
                  </h3>
                  <p className="text-xs text-slate-500">
                    {inspectedVendor.vendorName} · {inspectedItem.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspected(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="font-semibold text-slate-900">{inspectedItem.name}</div>
                <div className="mt-1 text-slate-600">{inspectedItem.spec}</div>
                <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
                  <span>UOM: {inspectedItem.standardUom}</span>
                  <span>Qty: {inspectedItem.annualQty.toLocaleString("en-IN")}/yr</span>
                  <span>FY25 Base: ₹{inspectedItem.lastYearRateInr.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Normalization Math</span>
                  <StatusBadge cell={inspectedCell} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <div className="text-[11px] text-slate-500">Raw Quoted</div>
                    <div className="font-mono font-semibold text-slate-900">
                      {inspectedCell?.rawQuotedText ?? "Not Quoted"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Effective Landed (INR)</div>
                    <div className="font-mono text-sm font-bold text-emerald-700">
                      {getEffectiveUnitPrice(inspectedCell, inspectedVendor, rfx, costFlags) != null
                        ? `₹${getEffectiveUnitPrice(inspectedCell, inspectedVendor, rfx, costFlags)!.toLocaleString("en-IN")}`
                        : "Missing"}
                    </div>
                  </div>
                </div>
                <div className="rounded bg-slate-900 px-3 py-2 font-mono text-[11px] text-emerald-300">
                  {inspectedCell?.conversionFormula ?? "No conversion formula"}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Source: {inspectedCell?.sourceLocation ?? "N/A"}</span>
                  <span>
                    AI Confidence:{" "}
                    <strong>{Math.round((inspectedCell?.confidence ?? 0) * 100)}%</strong>
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3.5">
                <div className="font-semibold text-slate-800">Source Document Excerpt</div>
                <blockquote className="mt-1.5 border-l-2 border-orange-400 bg-orange-50/40 px-3 py-2 font-mono text-[11px] text-slate-800">
                  {inspectedCell?.sourceExcerpt ?? "No source snippet available."}
                </blockquote>
                {inspectedCell?.specMismatchNote && (
                  <div className="mt-2 flex items-start gap-1.5 rounded bg-rose-50 p-2 text-[11px] text-rose-900">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>Spec Drift Detected:</strong> {inspectedCell.specMismatchNote}
                    </span>
                  </div>
                )}
                {inspectedCell?.ambiguityNote && (
                  <div className="mt-2 flex items-start gap-1.5 rounded bg-amber-50 p-2 text-[11px] text-amber-900">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{inspectedCell.ambiguityNote}</span>
                  </div>
                )}
                {inspectedVendor.revisionHistory &&
                  inspectedVendor.revisionHistory.some((r) => r.skuId === inspectedItem.id) && (
                    <div className="mt-2 rounded border border-purple-200 bg-purple-50 p-2 text-[11px] text-purple-900">
                      <strong>Revision Audit Trail:</strong>
                      {inspectedVendor.revisionHistory
                        .filter((r) => r.skuId === inspectedItem.id)
                        .map((r, i) => (
                          <div key={i}>
                            v{r.version}:{" "}
                            {r.oldPriceInr != null
                              ? `₹${r.oldPriceInr.toLocaleString("en-IN")}`
                              : "N/A"}{" "}
                            → ₹{r.newPriceInr.toLocaleString("en-IN")} ({r.note})
                          </div>
                        ))}
                    </div>
                  )}

                {inspectedVendor.format === "jpg" && inspectedVendor.filePath && (
                  <div className="mt-3">
                    <div className="mb-1 text-[11px] font-medium text-slate-500">
                      Original Angled Photo Reference:
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={inspectedVendor.filePath}
                      alt={inspectedVendor.fileName}
                      className="max-h-56 w-full rounded border border-slate-200 object-contain bg-slate-100"
                    />
                  </div>
                )}
              </div>

              {/* Human-in-the-loop sign-off & override */}
              <div className="rounded-lg border border-purple-200 bg-purple-50/40 p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 font-semibold text-purple-950">
                  <Edit3 className="h-3.5 w-3.5" />
                  Buyer Verification &amp; Override (Updates Analyst Live)
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={overrideInput}
                    onChange={(e) => setOverrideInput(e.target.value)}
                    placeholder="Landed unit price (INR)"
                    className="flex-1 rounded-md border border-purple-200 bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = parseFloat(overrideInput);
                      if (Number.isFinite(val) && val > 0) {
                        onCellOverride(inspectedVendor.vendorId, inspectedItem.id, val, true);
                        setInspected(null);
                      }
                    }}
                    className="rounded-md bg-purple-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-800"
                  >
                    Save Override
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onCellOverride(inspectedVendor.vendorId, inspectedItem.id, null, true);
                      setInspected(null);
                    }}
                    className="flex-1 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    Approve Extracted Rate
                  </button>
                  {inspectedCell?.overriddenPriceInr != null && (
                    <button
                      type="button"
                      onClick={() => {
                        onCellOverride(inspectedVendor.vendorId, inspectedItem.id, null, false);
                        setInspected(null);
                      }}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
