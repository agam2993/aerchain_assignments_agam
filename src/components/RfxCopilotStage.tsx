"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ListChecks,
  ShieldCheck,
  ArrowRight,
  Search,
  Radio,
} from "lucide-react";
import { RfxDocument, SubCategory } from "@/lib/types";
import { formatInrCompact } from "@/lib/deterministic-engine";
import { MarkdownMessage } from "@/components/MarkdownMessage";

interface Props {
  rfx: RfxDocument;
  onUpdateRfx: (updater: (prev: RfxDocument) => RfxDocument) => void;
  onDispatchAndContinue: () => void;
}

const SUGGESTED_ITHW_PROMPTS = [
  "Increase SKU-01 (14\" Core Ultra 7 Laptop) annual qty to 95 units and tighten target rate to ₹81,500.",
  "Update payment terms target to Net 60 Days and raise Quality Pass Threshold to 80/100.",
  "Add a mandatory compliance question for TCO Certified Gen-9 / Energy Star laptop sustainability (weight 10).",
];

const SUGGESTED_PKG_PROMPTS = [
  "Increase SKU-01 (18x14x12 5-Ply) annual qty to 75,000 and tighten target rate to ₹49.50.",
  "Update payment terms target to Net 60 Days and raise Quality Pass Threshold to 80/100.",
  "Add a mandatory compliance question for EPR (Extended Producer Responsibility) plastic-free certification (weight 10).",
];

export function RfxCopilotStage({ rfx, onUpdateRfx, onDispatchAndContinue }: Props) {
  const suggestedPrompts =
    rfx.datasetId === "packaging" ? SUGGESTED_PKG_PROMPTS : SUGGESTED_ITHW_PROMPTS;
  const subCategories = useMemo(
    () => Array.from(new Set(rfx.lineItems.map((i) => i.subCategory))),
    [rfx.lineItems]
  );
  const showWeightCol = useMemo(
    () => rfx.lineItems.some((i) => i.weightKg != null),
    [rfx.lineItems]
  );
  const [input, setInput] = useState("");
  const [activeTab, setActiveTab] = useState<"items" | "questionnaire" | "terms">("items");
  const [categoryFilter, setCategoryFilter] = useState<SubCategory | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [dispatchChannel, setDispatchChannel] = useState<"Email (SMTP)" | "WhatsApp Business" | "Supplier Portal">("Email (SMTP)");
  const [dispatchConfirmed, setDispatchConfirmed] = useState(false);
  const appliedToolCallIds = useRef<Set<string>>(new Set());

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/rfx-copilot" }),
    []
  );

  const { messages, sendMessage, status, error } = useChat({ transport });
  const isBusy = status === "streaming" || status === "submitted";

  // Sync structured tool outputs from RFx Co-pilot directly into live RFx state
  useEffect(() => {
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      for (const part of msg.parts) {
        const p = part as {
          type: string;
          toolCallId?: string;
          state?: string;
          output?: Record<string, unknown>;
        };
        if (
          !p.toolCallId ||
          appliedToolCallIds.current.has(p.toolCallId) ||
          p.state !== "output-available" ||
          !p.output
        ) {
          continue;
        }

        if (p.type === "tool-update_rfx_terms") {
          const updates = p.output.updates as {
            paymentTermsTarget?: string;
            qualityPassThreshold?: number;
            scopeSummary?: string;
            addCommercialTerm?: string;
          };
          appliedToolCallIds.current.add(p.toolCallId);
          onUpdateRfx((prev) => ({
            ...prev,
            paymentTermsTarget: updates.paymentTermsTarget ?? prev.paymentTermsTarget,
            qualityPassThreshold: updates.qualityPassThreshold ?? prev.qualityPassThreshold,
            scopeSummary: updates.scopeSummary ?? prev.scopeSummary,
            commercialTerms: updates.addCommercialTerm
              ? [...prev.commercialTerms, updates.addCommercialTerm]
              : prev.commercialTerms,
          }));
        } else if (p.type === "tool-update_sku_item" && p.output.applied) {
          const skuId = String(p.output.skuId);
          const annualQty = Number(p.output.annualQty);
          const targetRateInr = Number(p.output.targetRateInr);
          appliedToolCallIds.current.add(p.toolCallId);
          onUpdateRfx((prev) => ({
            ...prev,
            lineItems: prev.lineItems.map((item) =>
              item.id === skuId
                ? {
                    ...item,
                    annualQty: Number.isFinite(annualQty) ? annualQty : item.annualQty,
                    targetRateInr: Number.isFinite(targetRateInr)
                      ? targetRateInr
                      : item.targetRateInr,
                  }
                : item
            ),
          }));
        } else if (p.type === "tool-add_sku_item" && p.output.applied) {
          const ni = p.output.newItem as RfxDocument["lineItems"][number];
          appliedToolCallIds.current.add(p.toolCallId);
          onUpdateRfx((prev) => ({
            ...prev,
            lineItems: [...prev.lineItems, ni],
          }));
        } else if (p.type === "tool-add_questionnaire_item" && p.output.applied) {
          const nq = p.output.newQuestion as {
            id: string;
            question: string;
            requirement: string;
            weight: number;
            mandatoryKnockout: boolean;
          };
          appliedToolCallIds.current.add(p.toolCallId);
          onUpdateRfx((prev) => ({
            ...prev,
            questionnaire: [...prev.questionnaire, nq],
          }));
        }
      }
    }
  }, [messages, onUpdateRfx]);

  const totalBaseline = useMemo(
    () => rfx.lineItems.reduce((s, i) => s + i.annualQty * i.lastYearRateInr, 0),
    [rfx.lineItems]
  );

  const filteredItems = useMemo(() => {
    return rfx.lineItems.filter((item) => {
      if (categoryFilter !== "ALL" && item.subCategory !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.id.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.spec.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rfx.lineItems, categoryFilter, search]);

  const handleSend = (text: string) => {
    if (!text.trim() || isBusy) return;
    sendMessage({ text }, { body: { rfx } });
    setInput("");
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: AI RFx Co-pilot Chat */}
      <div className="flex h-[680px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">RFx Authoring Co-pilot</h2>
              <p className="text-xs text-slate-500">
                Talk edits into the live 30-item RFx &amp; compliance spec
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
            Gemini 3 Flash
          </span>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="font-medium text-slate-800">
                Ready to refine {rfx.id} ({rfx.lineItems.length} SKUs · {formatInrCompact(totalBaseline)} baseline).
              </p>
              <p className="mt-1">
                Try modifying quantities, payment terms, quality pass thresholds, or adding compliance knockouts below—changes sync live to the right panel.
              </p>
              <div className="mt-3 flex flex-col gap-1.5">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs text-slate-700 transition hover:border-orange-300 hover:bg-orange-50/40"
                  >
                    &ldquo;{prompt}&rdquo;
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
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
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
                  if (part.type.startsWith("tool-")) {
                    const tp = part as { type: string; state?: string };
                    return (
                      <div
                        key={idx}
                        className="my-1.5 flex items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          Applied {part.type.replace("tool-", "")} (
                          {tp.state === "output-available" ? "synced" : "updating..."})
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
            <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              {error.message}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="border-t border-slate-100 p-3"
        >
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Co-pilot to adjust SKUs, terms, or quality rules..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              disabled={isBusy || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              {isBusy ? "Thinking" : "Send"}
            </button>
          </div>
        </form>
      </div>

      {/* Right: Live Structured RFx Spec & Dispatch */}
      <div className="flex h-[680px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                {rfx.id}
              </span>
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                Dispatched to 5 Vendors (Nov 18)
              </span>
            </div>
            <h2 className="mt-1 text-sm font-semibold text-slate-900">{rfx.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dispatchChannel}
              onChange={(e) =>
                setDispatchChannel(
                  e.target.value as "Email (SMTP)" | "WhatsApp Business" | "Supplier Portal"
                )
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700"
              title="Simulated outbound vendor dispatch channel"
            >
              <option value="Email (SMTP)">Channel: Email (SMTP)</option>
              <option value="WhatsApp Business">Channel: WhatsApp Business</option>
              <option value="Supplier Portal">Channel: Supplier Portal</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setDispatchConfirmed(true);
                onUpdateRfx((prev) => ({
                  ...prev,
                  dispatchedAt: new Date().toISOString(),
                }));
                onDispatchAndContinue();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700"
            >
              <Radio className="h-3.5 w-3.5" />
              {dispatchConfirmed ? "Re-Dispatch & View Inbox" : "Dispatch RFx → 5 Vendors"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-slate-500">Baseline Spend</div>
            <div className="text-sm font-semibold text-slate-900">
              {formatInrCompact(totalBaseline)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Line Items</div>
            <div className="text-sm font-semibold text-slate-900">{rfx.lineItems.length} SKUs</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Payment Target</div>
            <div className="text-sm font-semibold text-slate-900">{rfx.paymentTermsTarget}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Quality Gate</div>
            <div className="text-sm font-semibold text-slate-900">
              ≥ {rfx.qualityPassThreshold}/100 &amp; 0 Knockouts
            </div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 border-b border-slate-100 px-5 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab("items")}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium ${
              activeTab === "items"
                ? "border-orange-600 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Line Items ({rfx.lineItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("questionnaire")}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium ${
              activeTab === "questionnaire"
                ? "border-orange-600 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Quality Questionnaire ({rfx.questionnaire.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("terms")}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium ${
              activeTab === "terms"
                ? "border-orange-600 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Scope &amp; Terms
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === "items" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by SKU or item name..."
                    className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-orange-500"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as SubCategory | "ALL")}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                >
                  <option value="ALL">All Sub-Categories ({rfx.lineItems.length})</option>
                  {subCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Item &amp; Spec</th>
                      <th className="px-3 py-2">UOM</th>
                      {showWeightCol && <th className="px-3 py-2 text-right">Wt (kg)</th>}
                      <th className="px-3 py-2 text-right">Annual Qty</th>
                      <th className="px-3 py-2 text-right">FY25 Rate</th>
                      <th className="px-3 py-2 text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2 font-mono font-semibold text-slate-700">
                          {item.id}
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-medium text-slate-900">{item.name}</div>
                          <div className="text-[11px] text-slate-500">{item.spec}</div>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                          {item.standardUom}
                        </td>
                        {showWeightCol && (
                          <td className="px-3 py-2 text-right font-mono text-slate-600">
                            {item.weightKg != null ? item.weightKg.toFixed(2) : "—"}
                          </td>
                        )}
                        <td className="px-3 py-2 text-right font-mono text-slate-800">
                          {item.annualQty.toLocaleString("en-IN")}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">
                          ₹{item.lastYearRateInr.toLocaleString("en-IN")}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                          ₹{item.targetRateInr.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "questionnaire" && (
            <div className="space-y-2.5">
              {rfx.questionnaire.map((q) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                        {q.id}
                      </span>
                      <span className="text-xs font-semibold text-slate-900">{q.question}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        Weight: {q.weight}%
                      </span>
                      {q.mandatoryKnockout && (
                        <span className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                          <AlertTriangle className="h-3 w-3" />
                          Mandatory Knockout
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{q.requirement}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "terms" && (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg border border-slate-200 p-3.5">
                <h3 className="font-semibold text-slate-900">Scope Summary</h3>
                <p className="mt-1 leading-relaxed text-slate-600">{rfx.scopeSummary}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {rfx.deliveryLocations.map((loc) => (
                    <span
                      key={loc}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                    >
                      Hub: {loc}
                    </span>
                  ))}
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700">
                    FX Policy: 1 USD = ₹{rfx.fxAssumptions.USD_TO_INR.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3.5">
                <h3 className="font-semibold text-slate-900">Commercial Evaluation Rules</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-slate-600">
                  {rfx.commercialTerms.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
