"use client";

import { useMemo, useState } from "react";
import {
  FileEdit,
  Inbox,
  TableProperties,
  MessageSquareText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { getBaselineAnnualSpendInr } from "@/lib/rfx-data";
import { formatInrCompact } from "@/lib/deterministic-engine";
import {
  buildEmptyVendorSubmissions,
  buildVerifiedReferenceSubmissions,
  getRfxForDataset,
} from "@/lib/vendor-presets";
import { DatasetId, RfxDocument, VendorSubmission } from "@/lib/types";
import { RfxCopilotStage } from "@/components/RfxCopilotStage";
import { IngestionStage } from "@/components/IngestionStage";
import { ComparisonMatrixStage } from "@/components/ComparisonMatrixStage";
import { AnalystCopilotStage } from "@/components/AnalystCopilotStage";

type StageId = "rfx" | "inbox" | "matrix" | "analyst";

export default function HomePage() {
  const [datasetId, setDatasetId] = useState<DatasetId>("ithw");
  const [stage, setStage] = useState<StageId>("inbox");
  const [rfx, setRfx] = useState<RfxDocument>(() => getRfxForDataset("ithw"));
  const [vendors, setVendors] = useState<VendorSubmission[]>(() =>
    buildEmptyVendorSubmissions("ithw")
  );

  const handleSwitchDataset = (nextDataset: DatasetId) => {
    if (nextDataset === datasetId) return;
    setDatasetId(nextDataset);
    setRfx(getRfxForDataset(nextDataset));
    setVendors(buildEmptyVendorSubmissions(nextDataset));
    setStage("inbox");
  };

  const baselineSpend = useMemo(
    () => getBaselineAnnualSpendInr(rfx.lineItems),
    [rfx.lineItems]
  );

  const extractedCount = useMemo(
    () => vendors.filter((v) => v.extractionMeta.mode !== "not_extracted").length,
    [vendors]
  );

  const flaggedCellsCount = useMemo(() => {
    let count = 0;
    for (const v of vendors) {
      for (const c of Object.values(v.cells)) {
        if (
          !c.humanApproved &&
          c.overriddenPriceInr == null &&
          (c.status === "assumed" || c.status === "needs_review")
        ) {
          count += 1;
        }
      }
    }
    return count;
  }, [vendors]);

  const handleVendorUpdated = (updated: VendorSubmission) => {
    setVendors((prev) =>
      prev.map((v) => (v.vendorId === updated.vendorId ? updated : v))
    );
  };

  const handleAddCustomVendor = (added: VendorSubmission) => {
    setVendors((prev) => [...prev, added]);
  };

  const handleFxRateChange = (newUsdInr: number) => {
    const oldFx = rfx.fxAssumptions.USD_TO_INR;
    setRfx((prev) => ({
      ...prev,
      fxAssumptions: { ...prev.fxAssumptions, USD_TO_INR: newUsdInr },
    }));
    if (oldFx <= 0) return;
    const ratio = newUsdInr / oldFx;
    setVendors((prev) =>
      prev.map((v) => {
        const nextCells = { ...v.cells };
        let touched = false;
        for (const [skuId, cell] of Object.entries(nextCells)) {
          if (cell.rawCurrency === "USD" && cell.normalizedUnitPriceInr != null) {
            touched = true;
            const norm = +(cell.normalizedUnitPriceInr * ratio).toFixed(2);
            const eff =
              cell.effectiveLandedUnitPriceInr != null
                ? +(cell.effectiveLandedUnitPriceInr * ratio).toFixed(2)
                : norm;
            nextCells[skuId] = {
              ...cell,
              normalizedUnitPriceInr: norm,
              effectiveLandedUnitPriceInr: eff,
              conversionFormula: `${cell.rawQuotedText ?? ""} → FX @ ₹${newUsdInr.toFixed(2)}/USD = ₹${eff.toLocaleString("en-IN")}`,
            };
          }
        }
        return touched ? { ...v, cells: nextCells } : v;
      })
    );
  };

  const handleCellOverride = (
    vendorId: string,
    skuId: string,
    overridePriceInr: number | null,
    humanApproved: boolean
  ) => {
    setVendors((prev) =>
      prev.map((v) => {
        if (v.vendorId !== vendorId) return v;
        const existing = v.cells[skuId];
        if (!existing) return v;
        return {
          ...v,
          cells: {
            ...v.cells,
            [skuId]: {
              ...existing,
              overriddenPriceInr: overridePriceInr,
              humanApproved,
              status:
                existing.status === "missing" && overridePriceInr == null
                  ? "missing"
                  : humanApproved && existing.status === "needs_review"
                    ? "verified"
                    : existing.status,
            },
          },
        };
      })
    );
  };

  const steps: { id: StageId; label: string; sub: string; icon: React.ReactNode }[] = [
    {
      id: "rfx",
      label: "1. RFx Co-pilot",
      sub: `${rfx.lineItems.length} SKUs · ${rfx.questionnaire.length} Qs`,
      icon: <FileEdit className="h-4 w-4" />,
    },
    {
      id: "inbox",
      label: "2. Messy Vendor Inbox",
      sub: `${extractedCount}/${vendors.length} extracted`,
      icon: <Inbox className="h-4 w-4" />,
    },
    {
      id: "matrix",
      label: "3. Comparison & Trust",
      sub: flaggedCellsCount > 0 ? `${flaggedCellsCount} assumed/review` : "Normalized grid",
      icon: <TableProperties className="h-4 w-4" />,
    },
    {
      id: "analyst",
      label: "4. Analyst & Award",
      sub: "NL interrogation",
      icon: <MessageSquareText className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Enterprise Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
        <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-orange-500">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-slate-900">
                    AERCHAIN · KILL THE QUOTE SPREADSHEET
                  </span>
                  <span className="rounded bg-orange-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-orange-700">
                    {rfx.id}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {rfx.buyerCompany} · Baseline Spend:{" "}
                  <strong className="text-slate-800">{formatInrCompact(baselineSpend)}/yr</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {/* Category Switcher (Primary IT Hardware + Preserved Corrugated Packaging) */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => handleSwitchDataset("ithw")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    datasetId === "ithw"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  IT Hardware (₹4.14 Cr)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchDataset("packaging")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    datasetId === "packaging"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Packaging (₹4.16 Cr)
                </button>
              </div>

              {extractedCount === vendors.length ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  All {vendors.length} Quotes Extracted
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {extractedCount}/{vendors.length} Quotes Extracted
                </span>
              )}
            </div>
          </div>

          {/* 4-Stage Stepper */}
          <nav className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {steps.map((s) => {
              const active = stage === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStage(s.id)}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition ${
                    active
                      ? "border-orange-500 bg-orange-50/60 text-slate-900 shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                      active ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {s.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{s.label}</div>
                    <div className="truncate text-[11px] text-slate-500">{s.sub}</div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Active Workspace Stage */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {stage === "rfx" && (
          <RfxCopilotStage
            key={`rfx-${rfx.id}`}
            rfx={rfx}
            onUpdateRfx={(fn) => setRfx(fn)}
            onDispatchAndContinue={() => setStage("inbox")}
          />
        )}

        {stage === "inbox" && (
          <IngestionStage
            rfx={rfx}
            vendors={vendors}
            onVendorUpdated={handleVendorUpdated}
            onAddCustomVendor={handleAddCustomVendor}
            onLoadReferenceSnapshot={() =>
              setVendors(buildVerifiedReferenceSubmissions(datasetId))
            }
            onContinueToMatrix={() => setStage("matrix")}
          />
        )}

        {stage === "matrix" && (
          <ComparisonMatrixStage
            rfx={rfx}
            vendors={vendors}
            onFxRateChange={handleFxRateChange}
            onCellOverride={handleCellOverride}
            onContinueToAnalyst={() => setStage("analyst")}
          />
        )}

        {stage === "analyst" && (
          <AnalystCopilotStage
            key={`analyst-${rfx.id}`}
            rfx={rfx}
            vendors={vendors}
          />
        )}
      </main>
    </div>
  );
}
