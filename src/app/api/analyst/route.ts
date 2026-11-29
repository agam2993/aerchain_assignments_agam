import {
  streamText,
  UIMessage,
  convertToModelMessages,
  tool,
  createUIMessageStreamResponse,
  toUIMessageStream,
  isStepCount,
} from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import {
  computeVendorMetrics,
  formatInrCompact,
  getBaseUnitPrice,
  getEffectiveUnitPrice,
  simulateAwardScenario,
} from "@/lib/deterministic-engine";
import { CHAT_MODEL } from "@/lib/gemini-runner";
import { getRfxForDataset } from "@/lib/vendor-presets";
import { ChartSeriesSpec, RfxDocument, SubCategory, VendorSubmission } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const defaultRfx = getRfxForDataset(
    process.env.NEXT_PUBLIC_DEFAULT_DATASET === "packaging" ? "packaging" : "ithw"
  );
  const {
    messages,
    rfx = defaultRfx,
    vendors = [],
    includeWorkingCapital = false,
    includeCustomsDuty = false,
  }: {
    messages: UIMessage[];
    rfx?: RfxDocument;
    vendors?: VendorSubmission[];
    includeWorkingCapital?: boolean;
    includeCustomsDuty?: boolean;
  } = await req.json();

  const extractedCount = vendors.filter((v) => v.extractionMeta.mode !== "not_extracted").length;

  const instructions = `You are Aerchain's AI Procurement Analyst Co-pilot helping a senior buyer interrogate normalized multi-vendor quotes for ${rfx.id} (${rfx.title}) with ~₹4.13 Crore annual spend across 30 SKUs.

CRITICAL INTEGRITY RULES:
1. NEVER calculate totals, savings, or splits in your head. ALWAYS call the deterministic tools ('get_comparison_summary', 'query_sku_matrix', 'run_award_scenario') to get exact numbers grounded in the live extracted vendor dataset (including any human overrides or v2 revisions the buyer applied).
2. Explicitly call out "ugly edges" and trust caveats whenever relevant:
   - Missing lines (e.g., partial 27/30 quotes where raw quoted spend looks artificially low until imputed).
   - Quality knockouts (vendors failing mandatory MAF/BIS/BST COA or scoring <${rfx.qualityPassThreshold}/100).
   - Conditional rebate clawbacks (e.g., if a split pushes a vendor below their annual volume discount threshold, 'rebateClawbackWarnings' flags the forfeited discount!).
   - Spec drift & outlier guardrails (e.g., 1-Yr Carry-In Warranty instead of 3-Yr NBD Onsite, or >±40% variance flagged as Needs Review).
   - Working capital (10% p.a. WACC penalty on Net-15 Advance / LC vs Net 45) & Import Customs Duty (+7.5% BCD on CIF USD imports).
3. Whenever a comparison, vendor breakdown, or savings comparison benefits from a visual chart, call 'render_chart' in addition to your written Markdown table/analysis.
4. Format currency clearly in Indian notation (₹ Lakhs / ₹ Crore and ₹/unit) and present crisp tables and executive recommendations a VP of Procurement can sign off on.
5. Current state: ${extractedCount} of ${vendors.length} vendors extracted | Working Capital toggle: ${includeWorkingCapital ? "ON" : "OFF"} | Customs Duty toggle: ${includeCustomsDuty ? "ON" : "OFF"}.`;

  const result = streamText({
    model: google(CHAT_MODEL),
    maxRetries: 2,
    instructions,
    messages: await convertToModelMessages(messages),
    stopWhen: isStepCount(6),
    tools: {
      get_comparison_summary: tool({
        description:
          "Get exact computed totals, SKU coverage (X/30), quality scores, knockouts, imputed apples-to-apples basket spend, trust cell counts, spec-drift counts, and commercial caveats for all vendors.",
        inputSchema: z.object({
          includeTrustBreakdown: z.boolean().optional(),
          includeWorkingCapitalCost: z.boolean().optional(),
          includeImportCustomsDuty: z.boolean().optional(),
        }),
        execute: async ({
          includeWorkingCapitalCost,
          includeImportCustomsDuty,
        }) => {
          const flags = {
            includeWorkingCapital: includeWorkingCapitalCost ?? includeWorkingCapital,
            includeCustomsDuty: includeImportCustomsDuty ?? includeCustomsDuty,
          };
          const metrics = vendors.map((v) => computeVendorMetrics(v, rfx, flags));
          return {
            rfxId: rfx.id,
            fxAssumptionUsdToInr: rfx.fxAssumptions.USD_TO_INR,
            qualityPassThreshold: rfx.qualityPassThreshold,
            baselineAnnualSpendInr: metrics[0]?.fullBaselineSpendInr ?? 0,
            baselineFormatted: formatInrCompact(metrics[0]?.fullBaselineSpendInr ?? 0),
            vendors: metrics.map((m) => ({
              ...m,
              effectiveQuotedFormatted: formatInrCompact(m.effectiveQuotedSpendInr),
              imputedFullBasketFormatted: formatInrCompact(m.imputedFullBasketSpendInr),
            })),
          };
        },
      }),
      query_sku_matrix: tool({
        description:
          "Inspect line-item level normalized unit prices, variance vs last year, cheapest vendor per line, or flagged/assumed/missing cells.",
        inputSchema: z.object({
          subCategory: z
            .string()
            .optional()
            .describe("Sub-category name from the RFx or 'ALL'"),
          onlyFlaggedOrAssumed: z.boolean().optional(),
          onlyQualityClearedVendors: z.boolean().optional(),
          skuIds: z.array(z.string()).optional(),
        }),
        execute: async ({
          subCategory = "ALL",
          onlyFlaggedOrAssumed = false,
          onlyQualityClearedVendors = false,
          skuIds,
        }) => {
          const activeVendors = onlyQualityClearedVendors
            ? vendors.filter((v) => v.qualityCleared)
            : vendors;
          const skuSet = skuIds ? new Set(skuIds.map((s) => s.toUpperCase())) : null;

          const rows = rfx.lineItems
            .filter((item) => {
              if (subCategory !== "ALL" && item.subCategory !== subCategory) return false;
              if (skuSet && !skuSet.has(item.id)) return false;
              if (onlyFlaggedOrAssumed) {
                return activeVendors.some((v) => {
                  const st = v.cells[item.id]?.status;
                  return st === "assumed" || st === "needs_review" || st === "missing" || st === "converted";
                });
              }
              return true;
            })
            .map((item) => {
              const quotes = activeVendors.map((v) => {
                const c = v.cells[item.id];
                return {
                  vendorId: v.vendorId,
                  vendor: v.shortName,
                  qualityCleared: v.qualityCleared,
                  exWorksInr: getBaseUnitPrice(c),
                  effectiveLandedInr: getEffectiveUnitPrice(c, v, rfx, {
                    includeWorkingCapital,
                    includeCustomsDuty,
                  }),
                  status: c?.status ?? "missing",
                  confidence: c?.confidence ?? 0,
                  formula: c?.conversionFormula ?? "Not quoted",
                  specMismatchNote: c?.specMismatchNote ?? null,
                  outlierVariancePct: c?.outlierVariancePct ?? null,
                  ambiguityNote: c?.ambiguityNote ?? null,
                };
              });
              const valid = quotes
                .filter((q) => q.effectiveLandedInr != null)
                .sort((a, b) => a.effectiveLandedInr! - b.effectiveLandedInr!);
              return {
                skuId: item.id,
                name: item.name,
                subCategory: item.subCategory,
                uom: item.standardUom,
                annualQty: item.annualQty,
                lastYearRateInr: item.lastYearRateInr,
                cheapestVendor: valid[0]?.vendor ?? "None",
                cheapestPriceInr: valid[0]?.effectiveLandedInr ?? null,
                quotes,
              };
            });

          return { count: rows.length, rows };
        },
      }),
      run_award_scenario: tool({
        description:
          "Simulate an exact procurement award strategy (single-vendor, unconstrained cheapest-per-line, quality-gated split, or 70/30 dual-source split), with optional vendor exclusions, category filters, or USD FX sensitivity override.",
        inputSchema: z.object({
          mode: z.enum([
            "single_vendor_best",
            "cheapest_per_line_unconstrained",
            "quality_gated_split",
            "resilient_70_30_split",
          ]),
          excludeVendorIds: z.array(z.string()).optional(),
          subCategoryFilter: z
            .string()
            .optional()
            .describe("Sub-category name from the RFx or 'ALL'"),
          usdToInrOverride: z
            .number()
            .optional()
            .describe("Optional FX sensitivity override, e.g. 88.0 instead of 84.5"),
          includeWorkingCapitalCost: z.boolean().optional(),
          includeImportCustomsDuty: z.boolean().optional(),
          includeLineAllocations: z.boolean().optional(),
        }),
        execute: async ({
          mode,
          excludeVendorIds,
          subCategoryFilter = "ALL",
          usdToInrOverride,
          includeWorkingCapitalCost,
          includeImportCustomsDuty,
          includeLineAllocations = false,
        }) => {
          const sim = simulateAwardScenario(vendors, rfx, {
            mode,
            excludeVendorIds,
            subCategoryFilter: subCategoryFilter as SubCategory | "ALL",
            usdToInrOverride,
            includeWorkingCapital: includeWorkingCapitalCost ?? includeWorkingCapital,
            includeCustomsDuty: includeImportCustomsDuty ?? includeCustomsDuty,
          });
          return {
            scenarioName: sim.scenarioName,
            description: sim.description,
            qualityGated: sim.qualityGated,
            coveredSkus: sim.coveredSkus,
            totalSkus: sim.totalSkus,
            totalLandedSpendInr: sim.totalLandedSpendInr,
            totalLandedFormatted: formatInrCompact(sim.totalLandedSpendInr),
            baselineSpendInr: sim.baselineSpendInr,
            baselineFormatted: formatInrCompact(sim.baselineSpendInr),
            savingsInr: sim.savingsInr,
            savingsFormatted: formatInrCompact(sim.savingsInr),
            savingsPct: sim.savingsPct,
            rebateClawbackWarnings: sim.rebateClawbackWarnings,
            workingCapitalIncluded: sim.workingCapitalIncluded,
            customsDutyIncluded: sim.customsDutyIncluded,
            vendorBreakdown: sim.vendorBreakdown.map((vb) => ({
              ...vb,
              annualSpendFormatted: formatInrCompact(vb.annualSpendInr),
            })),
            missingSkuHandling: sim.missingSkuHandling,
            allocations: includeLineAllocations ? sim.allocations : undefined,
          };
        },
      }),
      render_chart: tool({
        description:
          "Render an interactive bar or stacked bar chart directly inside the analyst response UI.",
        inputSchema: z.object({
          type: z.enum(["bar", "stacked_bar"]),
          title: z.string(),
          subtitle: z.string().optional(),
          xKey: z.string(),
          yUnit: z.enum(["INR_LAKHS", "INR", "PERCENT", "COUNT"]),
          series: z.array(
            z.object({
              key: z.string(),
              label: z.string(),
              color: z.string(),
            })
          ),
          data: z.array(z.record(z.string(), z.union([z.string(), z.number()]))),
        }),
        execute: async (spec: ChartSeriesSpec) => spec,
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
