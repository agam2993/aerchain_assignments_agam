"use client";

import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  Send,
  Sparkles,
  Download,
  Printer,
  CheckCircle2,
  BarChart3,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatInrCompact, simulateAwardScenario } from "@/lib/deterministic-engine";
import { ChartSeriesSpec, RfxDocument, VendorSubmission } from "@/lib/types";
import { MarkdownMessage } from "@/components/MarkdownMessage";

interface Props {
  rfx: RfxDocument;
  vendors: VendorSubmission[];
  includeWorkingCapital: boolean;
  includeCustomsDuty: boolean;
  onToggleWorkingCapital: () => void;
  onToggleCustomsDuty: () => void;
}

const KILLER_ITHW_QUESTIONS = [
  "What if we split it, cheapest per line, but only among vendors who cleared the quality questionnaire? Include a chart comparing all scenarios.",
  "Compare single-vendor Sahyadri vs Quality-Gated Split vs 70/30 Resilient Dual-Source — does Sahyadri breach its ₹2.0 Cr volume discount threshold in any split?",
  "Why is Deccan Infotech's raw total misleading, and which SKUs have Spec Drift, assumptions, or conversions?",
  "What happens if we include Working Capital (10% WACC) and +7.5% Import Customs Duty, or if USD/INR moves to ₹88?",
];

const KILLER_PKG_QUESTIONS = [
  "What if we split it, cheapest per line, but only among vendors who cleared the quality questionnaire? Include a chart comparing all scenarios.",
  "Compare single-vendor Apex vs Quality-Gated Split vs 70/30 Resilient Dual-Source. How much extra does resilience cost?",
  "Why is Deccan's raw total misleading, and which numbers in the matrix rely on assumptions or conversions?",
  "What happens if USD/INR moves to ₹88 and we reconsider Pacific Rim—does quality risk outweigh the rate?",
];

function AnalystChartCard({ spec }: { spec: ChartSeriesSpec }) {
  return (
    <div className="my-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="mb-2 flex items-center gap-1.5">
        <BarChart3 className="h-4 w-4 text-orange-600" />
        <div>
          <div className="text-xs font-semibold text-slate-900">{spec.title}</div>
          {spec.subtitle && <div className="text-[11px] text-slate-500">{spec.subtitle}</div>}
        </div>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={spec.data} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey={spec.xKey} tick={{ fontSize: 10, fill: "#475569" }} />
            <YAxis tick={{ fontSize: 10, fill: "#475569" }} />
            <Tooltip contentStyle={{ fontSize: "11px" }} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {spec.series.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color || "#ea580c"}
                stackId={spec.type === "stacked_bar" ? "a" : undefined}
                radius={[4, 4, 0, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function AnalystCopilotStage({
  rfx,
  vendors,
  includeWorkingCapital,
  includeCustomsDuty,
  onToggleWorkingCapital,
  onToggleCustomsDuty,
}: Props) {
  const killerQuestions =
    rfx.datasetId === "packaging" ? KILLER_PKG_QUESTIONS : KILLER_ITHW_QUESTIONS;
  const [input, setInput] = useState("");
  const [scenarioMode, setScenarioMode] = useState<
    | "quality_gated_split"
    | "resilient_70_30_split"
    | "single_vendor_best"
    | "cheapest_per_line_unconstrained"
  >("quality_gated_split");
  const [exporting, setExporting] = useState(false);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/analyst" }),
    []
  );

  const { messages, sendMessage, status, error } = useChat({ transport });
  const isBusy = status === "streaming" || status === "submitted";

  const activeScenario = useMemo(
    () =>
      simulateAwardScenario(vendors, rfx, {
        mode: scenarioMode,
        includeWorkingCapital,
        includeCustomsDuty,
      }),
    [vendors, rfx, scenarioMode, includeWorkingCapital, includeCustomsDuty]
  );

  const handleAsk = (text: string) => {
    if (!text.trim() || isBusy) return;
    sendMessage(
      { text },
      { body: { rfx, vendors, includeWorkingCapital, includeCustomsDuty } }
    );
    setInput("");
  };

  async function handleExportExcel() {
    setExporting(true);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rfx,
          vendors,
          scenarioMode,
          includeWorkingCapital,
          includeCustomsDuty,
        }),
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${rfx.id}-Award-Analysis.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  const extractedCount = useMemo(
    () => vendors.filter((v) => v.extractionMeta.mode !== "not_extracted").length,
    [vendors]
  );

  return (
    <>
    {extractedCount === 0 && (
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 no-print">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
        <span>
          <strong>No vendor quotes extracted yet.</strong> Go to <strong>Stage 2 (Messy Vendor Inbox)</strong> and run Live Gemini Extraction first so the Analyst Co-pilot &amp; Award Simulator operate on real extracted pricing.
        </span>
      </div>
    )}
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 no-print">
      {/* Left: Natural-Language Analyst Chat */}
      <div className="flex h-[700px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-orange-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Natural-Language Analyst Co-pilot
              </h2>
              <p className="text-xs text-slate-500">
                Real Gemini tool-calling over normalized data · Deterministic math · Interactive charts
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
            Live Dataset Grounded
          </span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <p className="font-semibold text-slate-900">
                Stop clicking spreadsheets — ask any commercial, quality, or split-award question.
              </p>
              <p className="mt-1 text-slate-600">
                Every calculation runs through deterministic scenario &amp; comparison tools over your extracted quotes (including any manual overrides).
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2">
                {killerQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleAsk(q)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 transition hover:border-orange-400 hover:bg-orange-50/40"
                  >
                    &ldquo;{q}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[95%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-800"
                }`}
              >
                {m.parts.map((part, idx) => {
                  if (part.type === "text") {
                    return m.role === "assistant" ? (
                      <MarkdownMessage key={idx} text={part.text} />
                    ) : (
                      <div key={idx} className="whitespace-pre-wrap">
                        {part.text}
                      </div>
                    );
                  }
                  if (part.type === "tool-render_chart") {
                    const tp = part as {
                      state?: string;
                      output?: ChartSeriesSpec;
                    };
                    if (tp.state === "output-available" && tp.output) {
                      return <AnalystChartCard key={idx} spec={tp.output} />;
                    }
                    return (
                      <div key={idx} className="my-1 text-[11px] text-slate-500">
                        Rendering chart...
                      </div>
                    );
                  }
                  if (part.type.startsWith("tool-")) {
                    const tp = part as { type: string; state?: string };
                    return (
                      <div
                        key={idx}
                        className="my-1 inline-flex items-center gap-1.5 mr-1.5 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        <span>
                          {part.type.replace("tool-", "")} (
                          {tp.state === "output-available" ? "verified" : "running..."})
                        </span>
                      </div>
                    );
                  }
                  return null;
                })}
              </div>
            </div>
          ))}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error.message}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="border-t border-slate-100 p-3 no-print"
        >
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything across all 5 vendors, 30 SKUs, footnotes, and quality scores..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              disabled={isBusy || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-700 disabled:opacity-40"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Ask
            </button>
          </div>
        </form>
      </div>

      {/* Right: Defensible Award Decision Simulator & Exports */}
      <div className="flex h-[700px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Award Decision Simulator</h3>
            <p className="text-xs text-slate-500">Live deterministic modeling &amp; executive exports</p>
          </div>

          <div className="flex items-center gap-1.5 no-print">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "Exporting..." : "Export .xlsx"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Brief
            </button>
          </div>
        </div>

        <div className="border-b border-slate-100 bg-slate-50/70 p-3 no-print">
          <label className="text-[11px] font-medium text-slate-600">Select Award Strategy:</label>
          <select
            value={scenarioMode}
            onChange={(e) =>
              setScenarioMode(
                e.target.value as
                  | "quality_gated_split"
                  | "resilient_70_30_split"
                  | "single_vendor_best"
                  | "cheapest_per_line_unconstrained"
              )
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
          >
            <option value="quality_gated_split">
              1. Quality-Gated Cheapest-Per-Line Split (Recommended)
            </option>
            <option value="resilient_70_30_split">
              2. Quality-Gated 70/30 Dual-Source Split (Supply Resilience)
            </option>
            <option value="single_vendor_best">
              3. Single-Vendor Best Qualified Award (Full Basket)
            </option>
            <option value="cheapest_per_line_unconstrained">
              4. Unconstrained Cheapest-Per-Line (Ignores Quality Gate)
            </option>
          </select>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-700">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={includeWorkingCapital}
                onChange={onToggleWorkingCapital}
              />
              <span>Working Capital (10% WACC)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={includeCustomsDuty}
                onChange={onToggleCustomsDuty}
              />
              <span>Import Duty (+7.5% BCD)</span>
            </label>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-slate-200 p-2.5">
              <div className="text-[10px] text-slate-500">Projected Spend</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {formatInrCompact(activeScenario.totalLandedSpendInr)}
              </div>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
              <div className="text-[10px] text-emerald-700">Annual Savings</div>
              <div className="mt-0.5 text-sm font-bold text-emerald-800">
                {formatInrCompact(activeScenario.savingsInr)} ({activeScenario.savingsPct}%)
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5">
              <div className="text-[10px] text-slate-500">Coverage</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">
                {activeScenario.coveredSkus}/{activeScenario.totalSkus} SKUs
              </div>
            </div>
          </div>

          {!activeScenario.qualityGated && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Compliance Warning:</strong> This unconstrained scenario awards lines to vendors who failed mandatory quality/compliance knockouts.
              </span>
            </div>
          )}

          {activeScenario.rebateClawbackWarnings.map((w, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-950"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{w}</span>
            </div>
          ))}

          {/* Vendor Allocation Share */}
          <div className="space-y-2 rounded-lg border border-slate-200 p-3">
            <div className="font-semibold text-slate-900">Award Allocation by Vendor</div>
            {activeScenario.vendorBreakdown.map((vb) => (
              <div key={vb.vendorId} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-800">
                    {vb.vendorName}{" "}
                    {!vb.qualityCleared && (
                      <span className="rounded bg-red-100 px-1 text-[10px] text-red-700">
                        UNQUALIFIED
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-slate-700">
                    {vb.skusWon} SKUs · {formatInrCompact(vb.annualSpendInr)} ({vb.sharePct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      vb.qualityCleared ? "bg-orange-500" : "bg-red-500"
                    }`}
                    style={{ width: `${Math.min(100, vb.sharePct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Line-by-Line Award Preview */}
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <div className="bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700">
              Line-Level Allocation ({activeScenario.allocations.length} Lines)
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
              {activeScenario.allocations.map((a) => (
                <div key={a.skuId} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-semibold text-slate-800">
                      {a.skuId} · {a.selectedVendorName}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">{a.rationale}</div>
                  </div>
                  <div className="shrink-0 text-right font-mono">
                    <div className="text-[11px] font-semibold text-slate-900">
                      ₹{a.effectiveUnitPriceInr.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-emerald-700">
                      Save {formatInrCompact(a.savingsInr)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Dedicated Unclipped Executive Award Decision Memo for Print / Save as PDF */}
    <div className="hidden print:block space-y-5 text-xs text-slate-900">
      <div className="border-b-2 border-slate-900 pb-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-orange-700">
          Aerchain AI Procurement Award Brief · {rfx.id}
        </div>
        <h1 className="mt-1 text-xl font-bold text-slate-900">{rfx.title}</h1>
        <p className="mt-0.5 text-slate-600">
          {rfx.buyerCompany} · Strategy: <strong>{activeScenario.scenarioName}</strong> · FX Assumption: 1 USD = ₹{rfx.fxAssumptions.USD_TO_INR.toFixed(2)}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <div className="rounded border border-slate-300 p-2.5">
          <div className="text-[10px] text-slate-500">FY25 Baseline Spend</div>
          <div className="text-sm font-bold">{formatInrCompact(activeScenario.baselineSpendInr)}</div>
        </div>
        <div className="rounded border border-slate-300 p-2.5">
          <div className="text-[10px] text-slate-500">Recommended Award</div>
          <div className="text-sm font-bold">{formatInrCompact(activeScenario.totalLandedSpendInr)}</div>
        </div>
        <div className="rounded border border-slate-300 p-2.5">
          <div className="text-[10px] text-slate-500">Net Annual Savings</div>
          <div className="text-sm font-bold text-emerald-700">
            {formatInrCompact(activeScenario.savingsInr)} ({activeScenario.savingsPct}%)
          </div>
        </div>
        <div className="rounded border border-slate-300 p-2.5">
          <div className="text-[10px] text-slate-500">SKU Coverage</div>
          <div className="text-sm font-bold">{activeScenario.coveredSkus}/{activeScenario.totalSkus} SKUs</div>
        </div>
      </div>

      <div>
        <h2 className="mb-1.5 text-sm font-bold">Vendor Award Split &amp; Compliance Standing</h2>
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 px-2 py-1 text-left">Vendor</th>
              <th className="border border-slate-300 px-2 py-1 text-right">SKUs Won</th>
              <th className="border border-slate-300 px-2 py-1 text-right">Award Spend</th>
              <th className="border border-slate-300 px-2 py-1 text-right">Share %</th>
              <th className="border border-slate-300 px-2 py-1 text-left">Quality Gate</th>
            </tr>
          </thead>
          <tbody>
            {activeScenario.vendorBreakdown.map((vb) => (
              <tr key={vb.vendorId}>
                <td className="border border-slate-300 px-2 py-1 font-medium">{vb.vendorName}</td>
                <td className="border border-slate-300 px-2 py-1 text-right">{vb.skusWon}</td>
                <td className="border border-slate-300 px-2 py-1 text-right">{formatInrCompact(vb.annualSpendInr)}</td>
                <td className="border border-slate-300 px-2 py-1 text-right">{vb.sharePct}%</td>
                <td className="border border-slate-300 px-2 py-1">{vb.qualityCleared ? "CLEARED" : "KNOCKOUT FAIL"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h2 className="mb-1.5 text-sm font-bold">30-SKU Line-Item Award Schedule</h2>
        <table className="w-full border-collapse border border-slate-300 text-[10px]">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 px-1.5 py-1 text-left">SKU</th>
              <th className="border border-slate-300 px-1.5 py-1 text-left">Item</th>
              <th className="border border-slate-300 px-1.5 py-1 text-right">Qty</th>
              <th className="border border-slate-300 px-1.5 py-1 text-left">Awarded Vendor</th>
              <th className="border border-slate-300 px-1.5 py-1 text-right">Landed Rate</th>
              <th className="border border-slate-300 px-1.5 py-1 text-right">Savings</th>
            </tr>
          </thead>
          <tbody>
            {activeScenario.allocations.map((a) => (
              <tr key={a.skuId}>
                <td className="border border-slate-300 px-1.5 py-1 font-mono">{a.skuId}</td>
                <td className="border border-slate-300 px-1.5 py-1">{a.itemName}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right">{a.annualQty.toLocaleString("en-IN")}</td>
                <td className="border border-slate-300 px-1.5 py-1">{a.selectedVendorName}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right">₹{a.effectiveUnitPriceInr.toLocaleString("en-IN")}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right">{formatInrCompact(a.savingsInr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
}
