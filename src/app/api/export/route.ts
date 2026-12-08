import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import {
  computeVendorMetrics,
  getEffectiveUnitPrice,
  simulateAwardScenario,
} from "@/lib/deterministic-engine";
import { getRfxForDataset } from "@/lib/vendor-presets";
import { RfxDocument, VendorSubmission } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const defaultRfx = getRfxForDataset(
      process.env.NEXT_PUBLIC_DEFAULT_DATASET === "packaging" ? "packaging" : "ithw"
    );
    const {
      rfx = defaultRfx,
      vendors = [],
      scenarioMode = "quality_gated_split",
      includeWorkingCapital = false,
      includeCustomsDuty = false,
    }: {
      rfx?: RfxDocument;
      vendors?: VendorSubmission[];
      scenarioMode?:
        | "single_vendor_best"
        | "cheapest_per_line_unconstrained"
        | "quality_gated_split"
        | "resilient_70_30_split";
      includeWorkingCapital?: boolean;
      includeCustomsDuty?: boolean;
    } = await req.json();

    const flags = { includeWorkingCapital, includeCustomsDuty };
    const scenario = simulateAwardScenario(vendors, rfx, {
      mode: scenarioMode,
      ...flags,
    });
    const metrics = vendors.map((v) => computeVendorMetrics(v, rfx, flags));

    const wb = new ExcelJS.Workbook();
    wb.creator = "Aerchain AI RFx Co-pilot";

    // Tab 1: Executive Award Summary
    const summarySheet = wb.addWorksheet("Executive Award Summary");
    summarySheet.mergeCells("A1:F1");
    summarySheet.getCell("A1").value = `${rfx.id} — ${rfx.title}`;
    summarySheet.getCell("A1").font = { bold: true, size: 14 };
    summarySheet.addRow(["Buyer", rfx.buyerCompany, "Recommended Scenario", scenario.scenarioName]);
    summarySheet.addRow([
      "Baseline Annual Spend (INR)",
      scenario.baselineSpendInr,
      "Recommended Spend (INR)",
      scenario.totalLandedSpendInr,
      "Projected Savings (INR)",
      scenario.savingsInr,
    ]);
    summarySheet.addRow([]);
    const vHdr = summarySheet.addRow([
      "Vendor",
      "Format",
      "Quality Score",
      "Quality Status",
      "Coverage",
      "Imputed Full-Basket Spend (INR)",
      "Awarded SKUs",
      "Awarded Spend (INR)",
      "Commercial Terms / Caveats",
    ]);
    vHdr.font = { bold: true };

    for (const m of metrics) {
      const alloc = scenario.vendorBreakdown.find((b) => b.vendorId === m.vendorId);
      summarySheet.addRow([
        m.vendorName,
        m.format.toUpperCase(),
        m.qualityScore,
        m.qualityCleared ? "CLEARED" : m.mandatoryKnockoutFailed ? "KNOCKOUT FAIL" : "FAIL",
        `${m.coveredSkus}/${m.totalSkus}`,
        m.imputedFullBasketSpendInr,
        alloc?.skusWon ?? 0,
        alloc?.annualSpendInr ?? 0,
        `${m.freightClause} | ${m.rebateClause} | ${m.paymentTerms}`,
      ]);
    }
    summarySheet.columns.forEach((c) => {
      c.width = 24;
    });

    // Tab 2: 30-SKU Normalized Comparison & Award Split
    const matrixSheet = wb.addWorksheet("30-SKU Normalized Matrix");
    const mHdr = matrixSheet.addRow([
      "SKU",
      "Description",
      "Sub-Category",
      "UOM",
      "Annual Qty",
      "Last Year (INR)",
      ...vendors.map((v) => `${v.shortName} (Landed INR)`),
      "Recommended Vendor",
      "Award Unit Rate (INR)",
      "Annual Award Spend (INR)",
      "Savings vs Baseline (INR)",
      "Allocation Rationale",
    ]);
    mHdr.font = { bold: true };

    const allocMap = new Map(scenario.allocations.map((a) => [a.skuId, a]));
    for (const item of rfx.lineItems) {
      const a = allocMap.get(item.id);
      matrixSheet.addRow([
        item.id,
        item.name,
        item.subCategory,
        item.standardUom,
        item.annualQty,
        item.lastYearRateInr,
        ...vendors.map((v) => getEffectiveUnitPrice(v.cells[item.id], v, rfx, flags) ?? "NOT QUOTED"),
        a?.selectedVendorName ?? "-",
        a?.effectiveUnitPriceInr ?? 0,
        a?.annualSpendInr ?? 0,
        a?.savingsInr ?? 0,
        a?.rationale ?? "",
      ]);
    }
    matrixSheet.columns.forEach((c) => {
      c.width = 20;
    });
    matrixSheet.getColumn(2).width = 36;

    // Tab 3: Provenance & Audit Trail
    const auditSheet = wb.addWorksheet("Provenance & Audit Trail");
    const aHdr = auditSheet.addRow([
      "Vendor",
      "SKU",
      "Raw Quoted",
      "Normalized Base (INR)",
      "Effective Landed (INR)",
      "Trust Status",
      "Confidence",
      "Conversion Formula",
      "Source Location",
      "Ambiguity / Override Note",
    ]);
    aHdr.font = { bold: true };

    for (const v of vendors) {
      for (const item of rfx.lineItems) {
        const c = v.cells[item.id];
        if (!c) continue;
        auditSheet.addRow([
          v.shortName,
          item.id,
          c.rawQuotedText ?? "MISSING",
          c.normalizedUnitPriceInr ?? "",
          getEffectiveUnitPrice(c, v, rfx, flags) ?? "",
          c.overriddenPriceInr != null ? "HUMAN_OVERRIDDEN" : c.status.toUpperCase(),
          c.confidence,
          c.conversionFormula,
          c.sourceLocation,
          c.ambiguityNote ?? "",
        ]);
      }
    }
    auditSheet.columns.forEach((c) => {
      c.width = 24;
    });

    const buffer = await wb.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${rfx.id}-Award-Analysis.xlsx"`,
      },
    });
  } catch (err) {
    console.error("Export error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Export failed" },
      { status: 500 }
    );
  }
}
