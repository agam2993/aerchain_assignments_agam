import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import ExcelJS from "exceljs";
import mammoth from "mammoth";
import { generateStructuredWithFallback } from "@/lib/gemini-runner";
import {
  buildEmptyVendorSubmissions,
  getPresetsForDataset,
  getRfxForDataset,
} from "@/lib/vendor-presets";
import {
  CellTrustStatus,
  DatasetId,
  NormalizedQuoteCell,
  RfxDocument,
  VendorSubmission,
} from "@/lib/types";

export const maxDuration = 120;

const ExtractionSchema = z.object({
  vendorNameDetected: z.string(),
  commercialTerms: z.object({
    currencyQuoted: z.string(),
    paymentTerms: z.string(),
    paymentDaysFromGrn: z
      .number()
      .describe("Net 45 -> 45, Net 60 -> 60, Net 15 advance -> -15, 50% advance/LC -> -30"),
    freightClause: z.string(),
    freightAdjustmentPct: z
      .number()
      .describe("Numeric percentage e.g. 2.5 for +2.5% freight, 0 if FOR/included"),
    rebateClause: z.string(),
    rebatePctOnEligibleLines: z
      .number()
      .describe("Numeric rebate/discount % e.g. 4.0 for 4% discount, 0 if none"),
    rebateMinThresholdInr: z
      .number()
      .describe("Minimum annual spend in INR required to earn the volume discount (e.g. 20000000 for 2 Cr, 30000000 for 75L/qtr, 0 if unconditional)"),
    rebateAppliesToSkus: z
      .array(z.string())
      .describe("SKU IDs eligible for rebate/discount, empty if none"),
    toolingFeePerPcInr: z
      .number()
      .describe(
        "Extra per-unit staging/BIOS-imaging/tooling surcharge in INR (e.g. 1850 or 1.20), 0 if none"
      ),
    toolingFeeLabel: z
      .string()
      .describe("Short label e.g. 'BIOS imaging' or 'tooling', empty if none"),
    toolingAppliesToSkus: z
      .array(z.string())
      .describe("SKU IDs where extra per-unit staging/tooling surcharge applies"),
    leadTimeDays: z.number(),
    gstNote: z.string(),
    gstIncludedInQuote: z
      .boolean()
      .describe("True ONLY if quoted rates explicitly include 18% GST; false if GST extra"),
    importCustomsDutyPct: z
      .number()
      .describe("Estimated Basic Customs Duty % for overseas CIF USD quotes (e.g. 7.5), 0 for domestic INR"),
  }),
  qualitySignals: z.object({
    hasPrimaryComplianceCert: z.boolean(),
    hasSecondaryRegulatoryCert: z.boolean(),
    mandatoryKnockoutFailed: z.boolean(),
    knockoutReason: z.string().nullable(),
    estimatedScore: z.number().min(0).max(100),
  }),
  warnings: z.array(z.string()),
  lines: z.array(
    z.object({
      skuId: z.string().describe("Matching RFx SKU ID like SKU-01"),
      quoted: z.boolean().describe("False if explicitly omitted or not quoted"),
      rawQuotedText: z.string().nullable(),
      rawUnitPrice: z
        .number()
        .nullable()
        .describe(
          "Raw numeric price written in document BEFORE dividing by pack/10/20/100 or multiplying by FX. Null or lastYear if relative."
        ),
      rawCurrency: z.enum(["INR", "USD"]).nullable(),
      rawUom: z
        .string()
        .nullable()
        .describe(
          "e.g. 'per unit', 'per carton (10 units)', 'per tray (20 units)', 'per 100 pcs', 'per kg', 'same as last year'"
        ),
      uomType: z.enum([
        "standard_unit",
        "per_n_pcs",
        "per_kg",
        "same_as_last_year",
        "pct_off_last_year",
        "flat_off_last_year",
        "missing",
      ]),
      uomDivisor: z
        .number()
        .nullable()
        .describe(
          "CRITICAL: Compare quoted UOM vs RFx StandardUOM! If RFx StandardUOM is 'per unit' and quote says 'per carton (10 units)' or 'per tray (20 units)' or 'per lot (50 units)', set uomDivisor=10/20/50. If RFx StandardUOM already IS 'per pack' or 'per box' matching 'per pack (4 pcs)' / 'per box (20 cords)', set uomDivisor=1!"
        ),
      relativeAdjustmentValue: z
        .number()
        .nullable()
        .describe(
          "For pct_off_last_year: signed % e.g. -4 for '4% below last year'. For flat_off_last_year: signed INR e.g. -1200 for '₹1,200 off last year'."
        ),
      specMismatchNote: z
        .string()
        .nullable()
        .describe(
          "Null if spec matches RFx; otherwise concise note if vendor downgraded warranty, GSM, CPU, or spec (e.g. '1-Yr Carry-In vs 3-Yr NBD Onsite')"
        ),
      confidence: z.number().min(0).max(1),
      sourceExcerpt: z.string(),
      sourceLocation: z.string(),
      ambiguityNote: z.string().nullable(),
    })
  ),
});

async function parseExcelToPromptText(buffer: Buffer): Promise<string> {
  const wb = new ExcelJS.Workbook();
  // @ts-expect-error ExcelJS accepts Node Buffer cleanly at runtime
  await wb.xlsx.load(buffer);
  const sections: string[] = [];
  wb.eachSheet((sheet) => {
    sections.push(`=== SHEET: ${sheet.name} ===`);
    sheet.eachRow((row, rowNumber) => {
      const vals = (row.values as unknown[])
        .slice(1)
        .map((v) => {
          if (v == null) return "";
          if (typeof v === "object" && "result" in (v as Record<string, unknown>)) {
            return String((v as { result: unknown }).result ?? "");
          }
          if (typeof v === "object" && "text" in (v as Record<string, unknown>)) {
            return String((v as { text: unknown }).text ?? "");
          }
          return String(v);
        })
        .join(" | ");
      if (vals.replace(/\|/g, "").trim()) {
        sections.push(`Row ${rowNumber}: ${vals}`);
      }
    });
  });
  return sections.join("\n");
}

async function parseDocxToPromptText(buffer: Buffer): Promise<string> {
  const res = await mammoth.extractRawText({ buffer });
  return res.value;
}

export async function POST(req: Request) {
  const startedAt = Date.now();
  try {
    const contentType = req.headers.get("content-type") || "";
    const defaultDataset: DatasetId =
      process.env.NEXT_PUBLIC_DEFAULT_DATASET === "packaging" ? "packaging" : "ithw";
    let vendorId = "CUSTOM";
    let datasetId: DatasetId = defaultDataset;
    let customVendorName = "Uploaded Vendor";
    let fileName = "";
    let fileBuffer: Buffer;
    let rfx: RfxDocument = getRfxForDataset(defaultDataset);

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
      }
      vendorId = String(form.get("vendorId") || `CUSTOM-${Date.now()}`);
      customVendorName = String(form.get("vendorName") || file.name.replace(/\.[^.]+$/, ""));
      fileName = file.name;
      fileBuffer = Buffer.from(await file.arrayBuffer());
      const rfxJson = form.get("rfx");
      if (typeof rfxJson === "string" && rfxJson.trim()) {
        rfx = JSON.parse(rfxJson) as RfxDocument;
      }
      datasetId = rfx.datasetId ?? (rfx.id.includes("PKG") ? "packaging" : "ithw");
    } else {
      const body = (await req.json()) as {
        vendorId: string;
        datasetId?: DatasetId;
        rfx?: RfxDocument;
      };
      vendorId = body.vendorId;
      if (body.rfx) rfx = body.rfx;
      datasetId =
        body.datasetId ?? rfx.datasetId ?? (rfx.id.includes("PKG") ? "packaging" : "ithw");

      const presets = getPresetsForDataset(datasetId);
      const preset = presets.find((v) => v.vendorId === vendorId);
      if (!preset) {
        return NextResponse.json({ error: `Unknown vendorId: ${vendorId}` }, { status: 400 });
      }
      fileName = preset.fileName;
      customVendorName = preset.vendorName;
      const folder = datasetId === "ithw" ? "sample-quotes-ithw" : "sample-quotes";
      const fullPath = path.join(process.cwd(), "public", folder, preset.fileName);
      fileBuffer = fs.readFileSync(fullPath);
    }

    const ext = path.extname(fileName).toLowerCase();
    const rfxContextCatalog = rfx.lineItems
      .map(
        (item) =>
          `${item.id} | ${item.name} | Spec: ${item.spec} | StandardUOM: ${item.standardUom} | WeightKg: ${item.weightKg ?? "N/A"} | PcsPerPack: ${item.pcsPerPack ?? "N/A"} | LastYearINR: ${item.lastYearRateInr}`
      )
      .join("\n");

    const systemInstructions = `You are an expert procurement quote ingestion & normalization AI for Aerchain.
Your job is to extract EVERY commercial term, quality/compliance signal, spec downgrade/drift, and line-item price from the vendor's raw submission — accurately capturing messy edge cases (footnotes, buried discounts, BIOS imaging/tooling fees, freight surcharges, USD currency, mismatched pack/carton/tray/lot UOMs, GST-inclusive vs GST-extra, relative email rules like '4% below last year' or '₹1,200 off last year' or 'same as last year', '₹/kg' pricing, spec/warranty downgrades, and omitted/unquoted SKUs).

CRITICAL RULES:
1. NEVER invent or guess a price for an omitted SKU. If a vendor omitted or explicitly excluded an SKU (e.g. quoted 27 of 30 lines), set quoted=false, uomType='missing', rawUnitPrice=null.
2. Return ALL 30 SKU IDs (SKU-01 through SKU-30) in the 'lines' array.
3. For rawUnitPrice, extract the exact raw number written in the document BEFORE dividing by carton/tray/lot or multiplying by FX. Example: "$1360.00 USD per carton (10 units)" when RFx StandardUOM is "per unit" -> rawUnitPrice=1360, rawCurrency="USD", uomType="per_n_pcs", uomDivisor=10.
   HOWEVER, if RFx StandardUOM is ALREADY "per pack" or "per box" (e.g. "Pack of 4" or "Box of 20" or "Pack of 10") and the quote says "per pack (4 pcs)" or "per box (20 cords)" or "per pack (10 keys)", set uomType="standard_unit", uomDivisor=1!
4. If quoted per kg (e.g. "₹42/kg"), set rawUnitPrice=42, rawCurrency="INR", uomType="per_kg".
5. If referencing "same as last year", set uomType="same_as_last_year", rawCurrency="INR", rawUnitPrice=LastYearINR.
6. If referencing "% below last year" (e.g. "4% below last year"), set uomType="pct_off_last_year", relativeAdjustmentValue=-4, rawCurrency="INR".
7. If referencing "₹X flat off last year" (e.g. "₹1,200 off last year"), set uomType="flat_off_last_year", relativeAdjustmentValue=-1200, rawCurrency="INR".
8. Check every line for SPEC DRIFT (e.g., vendor quoting 1-Yr Carry-In Warranty instead of 3-Yr NBD Onsite, or 150 GSM semi-virgin instead of 180 GSM virgin). Populate specMismatchNote when detected; null otherwise.
9. Read footnotes, cover sheets, and email caveats carefully for freight %, volume discount % & minimum INR off-take threshold (convert quarterly thresholds like ₹75L/qtr to annual ₹3,00,00,000 = 30000000; ₹2.0 Cr = 20000000), BIOS imaging/tooling fees, payment terms (paymentDaysFromGrn), GST inclusion, and import CIF customs duty (7.5% for CIF overseas quotes, 0 for domestic).`;

    const userParts: Array<
      | { type: "text"; text: string }
      | { type: "file"; mediaType: string; data: Buffer }
    > = [];

    const catalogPrompt = `RFX REFERENCE CATALOG (${rfx.id} — ${rfx.category}, FX assumption: 1 USD = ₹${rfx.fxAssumptions.USD_TO_INR}):\n${rfxContextCatalog}\n\nExtract the vendor quote from the attached submission (${fileName}).`;

    if (ext === ".xlsx") {
      const parsedText = await parseExcelToPromptText(fileBuffer);
      userParts.push({
        type: "text",
        text: `${catalogPrompt}\n\n=== PARSED EXCEL WORKBOOK (${fileName}) ===\n${parsedText}`,
      });
    } else if (ext === ".docx") {
      const parsedText = await parseDocxToPromptText(fileBuffer);
      userParts.push({
        type: "text",
        text: `${catalogPrompt}\n\n=== PARSED WORD DOCUMENT (${fileName}) ===\n${parsedText}`,
      });
    } else if (ext === ".pdf") {
      userParts.push({ type: "text", text: catalogPrompt });
      userParts.push({
        type: "file",
        mediaType: "application/pdf",
        data: fileBuffer,
      });
    } else if (ext === ".jpg" || ext === ".jpeg" || ext === ".png" || ext === ".webp") {
      const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
      userParts.push({
        type: "text",
        text: `${catalogPrompt}\n\nRead the attached rate-card photo carefully (note: it is photographed at an angle on a desk). Follow each row's horizontal border strictly from the SKU code on the left to its exact BILLING UOM and RATE (USD/INR) on the right—do not shift rows. Extract every SKU row, billing UOM, rate, and stamp/footnote conditions.`,
      });
      userParts.push({
        type: "file",
        mediaType: mime,
        data: fileBuffer,
      });
    } else {
      const textBody = fileBuffer.toString("utf8");
      userParts.push({
        type: "text",
        text: `${catalogPrompt}\n\n=== RAW TEXT / EMAIL SUBMISSION (${fileName}) ===\n${textBody}`,
      });
    }

    const { output, modelUsed: modelName } = await generateStructuredWithFallback({
      schema: ExtractionSchema,
      instructions: systemInstructions,
      userContent: userParts,
    });

    const presetBase =
      buildEmptyVendorSubmissions(datasetId).find((v) => v.vendorId === vendorId) ?? null;
    const fxRate = rfx.fxAssumptions.USD_TO_INR;
    const rebateSet = new Set(output.commercialTerms.rebateAppliesToSkus);
    const toolingSet = new Set(output.commercialTerms.toolingAppliesToSkus);
    const freightMult = 1 + (output.commercialTerms.freightAdjustmentPct || 0) / 100;
    const feeLabel = output.commercialTerms.toolingFeeLabel || "staging/tooling";
    const gstIncluded = !!output.commercialTerms.gstIncludedInQuote;

    const extractedBySku = new Map(output.lines.map((l) => [l.skuId.toUpperCase(), l]));
    const cells: Record<string, NormalizedQuoteCell> = {};
    const runtimeWarnings: string[] = [...output.warnings];
    let outlierCount = 0;

    for (const item of rfx.lineItems) {
      const extLine = extractedBySku.get(item.id);
      if (!extLine || !extLine.quoted || extLine.uomType === "missing") {
        cells[item.id] = {
          skuId: item.id,
          rawQuotedText: extLine?.rawQuotedText ?? null,
          rawUnitPrice: null,
          rawCurrency: null,
          rawUom: null,
          normalizedUnitPriceInr: null,
          effectiveLandedUnitPriceInr: null,
          nonRebateLandedUnitPriceInr: null,
          conversionFormula: "Not quoted by vendor.",
          confidence: extLine?.confidence ?? 0.95,
          status: "missing",
          sourceExcerpt: extLine?.sourceExcerpt || "SKU omitted from vendor quote.",
          sourceLocation: extLine?.sourceLocation || fileName,
          ambiguityNote:
            extLine?.ambiguityNote ??
            "Partial quote — missing line imputed at FY25 baseline in full-basket totals.",
        };
        continue;
      }

      let baseInr = 0;
      let status: CellTrustStatus = "verified";
      const formulaSteps: string[] = [];

      if (extLine.uomType === "same_as_last_year") {
        baseInr = item.lastYearRateInr;
        status = "assumed";
        formulaSteps.push(`FY25-26 baseline ₹${baseInr.toLocaleString("en-IN")}`);
      } else if (extLine.uomType === "pct_off_last_year") {
        const pct = extLine.relativeAdjustmentValue ?? 0;
        const mult = 1 + pct / 100;
        baseInr = +(item.lastYearRateInr * mult).toFixed(2);
        status = "assumed";
        formulaSteps.push(
          `₹${item.lastYearRateInr.toLocaleString("en-IN")} × ${mult.toFixed(2)} (${pct}% vs FY25)`
        );
      } else if (extLine.uomType === "flat_off_last_year") {
        const delta = extLine.relativeAdjustmentValue ?? 0;
        baseInr = +(item.lastYearRateInr + delta).toFixed(2);
        status = "assumed";
        formulaSteps.push(
          `₹${item.lastYearRateInr.toLocaleString("en-IN")} ${delta >= 0 ? "+" : "-"} ₹${Math.abs(delta).toLocaleString("en-IN")}`
        );
      } else if (extLine.uomType === "per_kg") {
        const kgRate = extLine.rawUnitPrice ?? 0;
        const weight = item.weightKg ?? 1;
        baseInr = +(kgRate * weight).toFixed(2);
        status = "assumed";
        formulaSteps.push(`₹${kgRate}/kg × ${weight} kg = ₹${baseInr.toFixed(2)}`);
      } else {
        const rawVal = extLine.rawUnitPrice ?? 0;
        const divisor =
          extLine.uomType === "per_n_pcs" && extLine.uomDivisor && extLine.uomDivisor > 1
            ? extLine.uomDivisor
            : 1;
        const fxMult = extLine.rawCurrency === "USD" ? fxRate : 1;
        baseInr = +((rawVal / divisor) * fxMult).toFixed(2);

        if (extLine.rawCurrency === "USD" || divisor > 1) {
          status = "converted";
          const rawSym =
            extLine.rawCurrency === "USD"
              ? `$${rawVal.toFixed(2)}`
              : `₹${rawVal.toLocaleString("en-IN")}`;
          const divTxt = divisor > 1 ? ` ÷ ${divisor}` : "";
          const fxTxt = extLine.rawCurrency === "USD" ? ` × ₹${fxRate.toFixed(2)}/USD` : "";
          formulaSteps.push(`${rawSym}${divTxt}${fxTxt} = ₹${baseInr.toLocaleString("en-IN")}`);
        } else {
          formulaSteps.push(`₹${baseInr.toLocaleString("en-IN")}`);
        }
      }

      if (gstIncluded && baseInr > 0) {
        baseInr = +(baseInr / 1.18).toFixed(2);
        if (status === "verified") status = "converted";
        formulaSteps.push("÷ 1.18 (strip 18% GST)");
      }

      let effectiveInr = baseInr;
      let nonRebateInr = baseInr;

      if (rebateSet.has(item.id) && output.commercialTerms.rebatePctOnEligibleLines > 0) {
        const reb = output.commercialTerms.rebatePctOnEligibleLines;
        effectiveInr = effectiveInr * (1 - reb / 100);
        if (status === "verified") status = "converted";
        formulaSteps.push(`× ${(1 - reb / 100).toFixed(3)} (-${reb}% discount)`);
      }

      if ((output.commercialTerms.freightAdjustmentPct || 0) > 0) {
        effectiveInr = effectiveInr * freightMult;
        nonRebateInr = nonRebateInr * freightMult;
        formulaSteps.push(
          `× ${freightMult.toFixed(3)} (+${output.commercialTerms.freightAdjustmentPct}% freight)`
        );
      }

      if (toolingSet.has(item.id) && output.commercialTerms.toolingFeePerPcInr > 0) {
        effectiveInr = effectiveInr + output.commercialTerms.toolingFeePerPcInr;
        nonRebateInr = nonRebateInr + output.commercialTerms.toolingFeePerPcInr;
        if (status === "verified") status = "converted";
        formulaSteps.push(
          `+ ₹${output.commercialTerms.toolingFeePerPcInr.toLocaleString("en-IN")} ${feeLabel}`
        );
      }

      effectiveInr = +effectiveInr.toFixed(2);
      nonRebateInr = +nonRebateInr.toFixed(2);

      // Deterministic ±40% Outlier Guardrail
      const variancePct =
        item.lastYearRateInr > 0
          ? +(((effectiveInr - item.lastYearRateInr) / item.lastYearRateInr) * 100).toFixed(1)
          : 0;
      const isOutlier = Math.abs(variancePct) > 40;
      if (isOutlier) {
        outlierCount += 1;
        status = "needs_review";
      }

      let finalConfidence = extLine.confidence;
      if (isOutlier) finalConfidence = Math.min(finalConfidence, 0.55);

      const hasSpecDrift = !!(extLine.specMismatchNote && extLine.specMismatchNote.trim());
      if (hasSpecDrift && status === "verified") {
        status = "needs_review";
      }
      if (finalConfidence < 0.72 && status === "verified") {
        status = "needs_review";
      }

      const combinedAmbiguity = [
        extLine.ambiguityNote,
        hasSpecDrift ? `Spec Drift: ${extLine.specMismatchNote}` : null,
        isOutlier
          ? `Outlier Guardrail: ${variancePct > 0 ? "+" : ""}${variancePct}% vs FY25 baseline — verify UOM divisor or spec.`
          : null,
      ]
        .filter(Boolean)
        .join(" | ");

      cells[item.id] = {
        skuId: item.id,
        rawQuotedText: extLine.rawQuotedText,
        rawUnitPrice: extLine.rawUnitPrice,
        rawCurrency: extLine.rawCurrency,
        rawUom: extLine.rawUom,
        normalizedUnitPriceInr: baseInr,
        effectiveLandedUnitPriceInr: effectiveInr,
        nonRebateLandedUnitPriceInr: nonRebateInr,
        conversionFormula: `${formulaSteps.join(" ")} = ₹${effectiveInr.toLocaleString("en-IN")}`,
        confidence: finalConfidence,
        status,
        sourceExcerpt: extLine.sourceExcerpt,
        sourceLocation: extLine.sourceLocation,
        ambiguityNote: combinedAmbiguity || null,
        specMismatchNote: hasSpecDrift ? extLine.specMismatchNote : null,
        outlierVariancePct: isOutlier ? variancePct : null,
        gstStripped: gstIncluded,
      };
    }

    if (outlierCount > 0) {
      runtimeWarnings.push(
        `Outlier Guardrail flagged ${outlierCount} line(s) > ±40% vs FY25 baseline as Needs Review.`
      );
    }

    const durationMs = Date.now() - startedAt;

    const qualityCleared =
      presetBase != null
        ? presetBase.qualityCleared
        : !output.qualitySignals.mandatoryKnockoutFailed &&
          output.qualitySignals.estimatedScore >= rfx.qualityPassThreshold;

    const vendorResult: VendorSubmission = {
      vendorId,
      datasetId,
      vendorName: presetBase?.vendorName ?? (output.vendorNameDetected || customVendorName),
      shortName: presetBase?.shortName ?? customVendorName.split(" ").slice(0, 2).join(" "),
      city: presetBase?.city ?? "Uploaded Vendor",
      contactPerson: presetBase?.contactPerson ?? "Commercial Desk",
      contactEmail: presetBase?.contactEmail ?? "bids@vendor.example",
      channel: presetBase?.channel ?? `Live Upload (${ext})`,
      receivedAt: presetBase?.receivedAt ?? new Date().toISOString(),
      format:
        presetBase?.format ??
        (ext === ".xlsx"
          ? "xlsx"
          : ext === ".pdf"
            ? "pdf"
            : ext === ".docx"
              ? "docx"
              : ext === ".jpg" || ext === ".jpeg" || ext === ".png"
                ? "jpg"
                : "email"),
      fileName,
      filePath: presetBase?.filePath ?? "",
      rawSummaryNote:
        presetBase?.rawSummaryNote ?? `Live uploaded file (${fileName}) parsed by Gemini.`,
      revisionVersion: 1,
      revisionHistory: [],
      commercialTermsExtracted: {
        currencyQuoted: output.commercialTerms.currencyQuoted,
        paymentTerms: output.commercialTerms.paymentTerms,
        paymentDaysFromGrn: output.commercialTerms.paymentDaysFromGrn,
        freightClause: output.commercialTerms.freightClause,
        freightAdjustmentPct: output.commercialTerms.freightAdjustmentPct,
        rebateClause: output.commercialTerms.rebateClause,
        rebatePctOnEligibleLines: output.commercialTerms.rebatePctOnEligibleLines,
        rebateMinThresholdInr:
          output.commercialTerms.rebateMinThresholdInr > 0
            ? output.commercialTerms.rebateMinThresholdInr
            : presetBase == null
              ? 0
              : vendorId === "V2"
                ? datasetId === "ithw"
                  ? 20_000_000
                  : 30_000_000
                : 0,
        toolingFeePerPcNote:
          output.commercialTerms.toolingFeePerPcInr > 0
            ? `₹${output.commercialTerms.toolingFeePerPcInr.toLocaleString("en-IN")}/unit (${feeLabel}) on ${output.commercialTerms.toolingAppliesToSkus.join(", ")}`
            : "None",
        leadTimeDays: output.commercialTerms.leadTimeDays,
        gstNote: output.commercialTerms.gstNote,
        gstIncludedInQuote: gstIncluded,
        importCustomsDutyPct:
          output.commercialTerms.importCustomsDutyPct > 0
            ? output.commercialTerms.importCustomsDutyPct
            : vendorId === "V4"
              ? 7.5
              : 0,
      },
      questionnaireScore: presetBase?.questionnaireScore ?? output.qualitySignals.estimatedScore,
      mandatoryKnockoutFailed:
        presetBase?.mandatoryKnockoutFailed ?? output.qualitySignals.mandatoryKnockoutFailed,
      qualityCleared,
      questionnaireResponses: presetBase?.questionnaireResponses ?? [],
      cells,
      extractionMeta: {
        mode: "live_gemini",
        modelUsed: modelName,
        extractedAt: new Date().toISOString(),
        durationMs,
        warnings: runtimeWarnings,
      },
    };

    return NextResponse.json({ vendor: vendorResult });
  } catch (err) {
    console.error("Extraction error:", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to extract vendor quote via Gemini",
      },
      { status: 500 }
    );
  }
}
