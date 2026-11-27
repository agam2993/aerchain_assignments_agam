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
import { INITIAL_RFX } from "@/lib/rfx-data";
import { ChartSeriesSpec, RfxDocument, SubCategory, VendorSubmission } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const {
    messages,
    rfx = INITIAL_RFX,
    vendors = [],
  }: {
    messages: UIMessage[];
    rfx?: RfxDocument;
    vendors?: VendorSubmission[];
  } = await req.json();

  const extractedCount = vendors.filter((v) => v.extractionMeta.mode !== "not_extracted").length;

  const instructions = `You are Aerchain's AI Procurement Analyst Co-pilot helping a senior buyer interrogate normalized multi-vendor quotes for ${rfx.id} (${rfx.title}) with ~₹4.16 Crore annual spend across 30 SKUs.

CRITICAL INTEGRITY RULES:
1. NEVER calculate totals, savings, or splits in your head. ALWAYS call the deterministic tools ('get_comparison_summary', 'query_sku_matrix', 'run_award_scenario') to get exact numbers grounded in the live extracted vendor dataset (including any human overrides the buyer made).
2. Explicitly call out "ugly edges" and trust caveats whenever relevant:
   - Missing lines (e.g., partial 27/30 quotes where raw quoted spend looks artificially low until imputed).
   - Quality knockouts (vendors failing mandatory BST COA or scoring <${rfx.qualityPassThreshold}/100).
   - Assumed/derived cells (e.g., ₹/kg converted using nominal weight, "same as last year" assumptions, estimated freight, USD FX rate ₹${rfx.fxAssumptions.USD_TO_INR}).
   - Buried commercial footnotes (volume rebates contingent on ₹75L/qtr off-take, tooling fees, Net-15 vs Net-45 payment terms).
3. Whenever a comparison, vendor breakdown, or savings comparison benefits from a visual chart, call 'render_chart' in addition to your written table/analysis.
4. Format currency clearly in Indian notation (₹ Lakhs / ₹ Crore and ₹/unit) and present crisp tables and executive recommendations a VP of Procurement can sign off on.
5. Current state: ${extractedCount} of ${vendors.length} vendors extracted.`;

  const result = streamText({
    model: google("gemini-2.5-flash"),
    instructions,
    messages: await convertToModelMessages(messages),
    stopWhen: isStepCount(6),
    tools: {
      get_comparison_summary: tool({
        description:
          "Get exact computed totals, SKU coverage (X/30), quality scores, knockouts, imputed apples-to-apples basket spend, trust cell counts, and commercial caveats for all vendors.",
        inputSchema: z.object({
          includeTrustBreakdown: z.boolean().optional(),
        }),
        execute: async () => {
          const metrics = vendors.map((v) => computeVendorMetrics(v, rfx));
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
            .enum([
              "ALL",
              "5-Ply Master Cartons",
              "3-Ply E-Commerce Boxes",
              "Partitions, Pads & Rolls",
              "Tapes, Strapping & Export Liners",
            ])
            .optional(),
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
                  effectiveLandedInr: getEffectiveUnitPrice(c),
                  status: c?.status ?? "missing",
                  confidence: c?.confidence ?? 0,
                  formula: c?.conversionFormula ?? "Not quoted",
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
            .enum([
              "ALL",
              "5-Ply Master Cartons",
              "3-Ply E-Commerce Boxes",
              "Partitions, Pads & Rolls",
              "Tapes, Strapping & Export Liners",
            ])
            .optional(),
          usdToInrOverride: z
            .number()
            .optional()
            .describe("Optional FX sensitivity override, e.g. 88.0 instead of 84.5"),
          includeLineAllocations: z.boolean().optional(),
        }),
        execute: async ({
          mode,
          excludeVendorIds,
          subCategoryFilter = "ALL",
          usdToInrOverride,
          includeLineAllocations = false,
        }) => {
          const sim = simulateAwardScenario(vendors, rfx, {
            mode,
            excludeVendorIds,
            subCategoryFilter: subCategoryFilter as SubCategory | "ALL",
            usdToInrOverride,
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
