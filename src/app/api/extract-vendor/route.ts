import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import ExcelJS from "exceljs";
import mammoth from "mammoth";
import { INITIAL_RFX } from "@/lib/rfx-data";
import { VENDOR_PRESETS, buildEmptyVendorSubmissions } from "@/lib/vendor-presets";
import {
  CellTrustStatus,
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
    freightClause: z.string(),
    freightAdjustmentPct: z.number().describe("Numeric percentage e.g. 4.0 for +4% freight, 0 if FOR/included"),
    rebateClause: z.string(),
    rebatePctOnEligibleLines: z.number().describe("Numeric rebate % e.g. 3.5 for 3.5% rebate, 0 if none"),
    rebateAppliesToSkus: z.array(z.string()).describe("SKU IDs eligible for rebate, empty if none"),
    toolingFeePerPcInr: z.number().describe("Extra tooling charge per piece in INR, 0 if none"),
    toolingAppliesToSkus: z.array(z.string()).describe("SKU IDs where tooling surcharge applies"),
    leadTimeDays: z.number(),
    gstNote: z.string(),
  }),
  qualitySignals: z.object({
    hasIso9001: z.boolean(),
    hasFsc: z.boolean(),
    hasBatchBstCoa: z.boolean(),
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
      rawUnitPrice: z.number().nullable().describe("Raw numeric price as written in quote (e.g. 55.00 for $55/100pcs, 42 for ₹42/kg)"),
      rawCurrency: z.enum(["INR", "USD"]).nullable(),
      rawUom: z.string().nullable().describe("e.g. 'per box', 'per 100 pcs', 'per case (24 rolls)', 'per kg', 'same as last year'"),
      uomType: z.enum(["standard_unit", "per_n_pcs", "per_kg", "same_as_last_year", "missing"]),
      uomDivisor: z.number().nullable().describe("If per_n_pcs (e.g. per 100 pcs or case of 24), the divisor N; otherwise 1 or null"),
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
    let vendorId = "CUSTOM";
    let customVendorName = "Uploaded Vendor";
    let fileName = "";
    let fileBuffer: Buffer;
    let rfx: RfxDocument = INITIAL_RFX;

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
    } else {
      const body = (await req.json()) as { vendorId: string; rfx?: RfxDocument };
      vendorId = body.vendorId;
      if (body.rfx) rfx = body.rfx;
      const preset = VENDOR_PRESETS.find((v) => v.vendorId === vendorId);
      if (!preset) {
        return NextResponse.json({ error: `Unknown vendorId: ${vendorId}` }, { status: 400 });
      }
      fileName = preset.fileName;
      customVendorName = preset.vendorName;
      const fullPath = path.join(process.cwd(), "public", "sample-quotes", preset.fileName);
      fileBuffer = fs.readFileSync(fullPath);
    }

    const ext = path.extname(fileName).toLowerCase();
    const rfxContextCatalog = rfx.lineItems
      .map(
        (item) =>
          `${item.id} | ${item.name} | SubCat: ${item.subCategory} | StandardUOM: ${item.standardUom} | WeightKg: ${item.weightKg ?? "N/A"} | LastYearINR: ${item.lastYearRateInr}`
      )
      .join("\n");

    const systemInstructions = `You are an expert procurement quote ingestion & normalization AI for Aerchain.
Your job is to extract EVERY commercial term, quality compliance signal, and line-item price from the vendor's raw submission — accurately capturing messy edge cases (footnotes, buried rebates, tooling fees, freight surcharges, USD currency, 'per 100 pcs' or 'per case' UOMs, '₹/kg' pricing, 'same as last year' references, and omitted/unquoted SKUs).

CRITICAL RULES:
1. NEVER invent or guess a price for an omitted SKU. If a vendor omitted or explicitly excluded an SKU (e.g. quoted 27 of 30 lines), set quoted=false, uomType='missing', rawUnitPrice=null.
2. Return ALL 30 SKU IDs (SKU-01 through SKU-30) in the 'lines' array.
3. For rawUnitPrice, extract the exact raw number written in the document BEFORE dividing by pack/100pcs or multiplying by FX or weight. Example: "$55.00 USD per 100 pcs" -> rawUnitPrice=55, rawCurrency="USD", uomType="per_n_pcs", uomDivisor=100.
4. If quoted per kg (e.g. "₹42/kg for 5-ply"), set rawUnitPrice=42, rawCurrency="INR", uomType="per_kg".
5. If referencing "same as last year", set uomType="same_as_last_year", rawCurrency="INR", rawUnitPrice=LastYearINR from the RFx catalog.
6. Read footnotes, cover sheets, and email caveats carefully for freight %, volume rebates, tooling fees, payment terms, and missing quality certs (like missing batch BST COA).`;

    const userParts: Array<
      | { type: "text"; text: string }
      | { type: "file"; mediaType: string; data: Buffer }
    > = [];

    const catalogPrompt = `RFX REFERENCE CATALOG (${rfx.id}, FX assumption: 1 USD = ₹${rfx.fxAssumptions.USD_TO_INR}):\n${rfxContextCatalog}\n\nExtract the vendor quote from the attached submission (${fileName}).`;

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

    const modelName = "gemini-2.5-flash";
    const { output } = await generateText({
      model: google(modelName),
      instructions: systemInstructions,
      output: Output.object({ schema: ExtractionSchema }),
      messages: [
        {
          role: "user",
          content: userParts,
        },
      ],
    });

    // Deterministically normalize every extracted line against RFx standard UOM, INR FX, freight, rebates & tooling
    const presetBase =
      buildEmptyVendorSubmissions().find((v) => v.vendorId === vendorId) ?? null;
    const fxRate = rfx.fxAssumptions.USD_TO_INR;
    const rebateSet = new Set(output.commercialTerms.rebateAppliesToSkus);
    const toolingSet = new Set(output.commercialTerms.toolingAppliesToSkus);
    const freightMult = 1 + (output.commercialTerms.freightAdjustmentPct || 0) / 100;

    const extractedBySku = new Map(output.lines.map((l) => [l.skuId.toUpperCase(), l]));
    const cells: Record<string, NormalizedQuoteCell> = {};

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
          conversionFormula: "Not quoted by vendor.",
          confidence: extLine?.confidence ?? 0.95,
          status: "missing",
          sourceExcerpt: extLine?.sourceExcerpt || "SKU omitted from vendor quote.",
          sourceLocation: extLine?.sourceLocation || fileName,
          ambiguityNote: extLine?.ambiguityNote ?? "Partial quote — missing line imputed at baseline in full-basket totals.",
        };
        continue;
      }

      let baseInr = 0;
      let status: CellTrustStatus = "verified";
      const formulaSteps: string[] = [];

      if (extLine.uomType === "same_as_last_year") {
        baseInr = item.lastYearRateInr;
        status = "assumed";
        formulaSteps.push(`FY25-26 baseline ₹${baseInr.toFixed(2)}`);
      } else if (extLine.uomType === "per_kg") {
        const kgRate = extLine.rawUnitPrice ?? 0;
        const weight = item.weightKg ?? 1;
        baseInr = +(kgRate * weight).toFixed(2);
        status = "assumed";
        formulaSteps.push(`₹${kgRate}/kg × ${weight} kg = ₹${baseInr.toFixed(2)}`);
      } else {
        const rawVal = extLine.rawUnitPrice ?? 0;
        const divisor = extLine.uomType === "per_n_pcs" && extLine.uomDivisor && extLine.uomDivisor > 1 ? extLine.uomDivisor : 1;
        const fxMult = extLine.rawCurrency === "USD" ? fxRate : 1;
        baseInr = +((rawVal / divisor) * fxMult).toFixed(2);

        if (extLine.rawCurrency === "USD" || divisor > 1) {
          status = "converted";
          const rawSym = extLine.rawCurrency === "USD" ? `$${rawVal.toFixed(2)}` : `₹${rawVal.toFixed(2)}`;
          const divTxt = divisor > 1 ? ` ÷ ${divisor}` : "";
          const fxTxt = extLine.rawCurrency === "USD" ? ` × ₹${fxRate.toFixed(2)}/USD` : "";
          formulaSteps.push(`${rawSym}${divTxt}${fxTxt} = ₹${baseInr.toFixed(2)}`);
        } else {
          formulaSteps.push(`₹${baseInr.toFixed(2)}`);
        }
      }

      let effectiveInr = baseInr;
      if (rebateSet.has(item.id) && output.commercialTerms.rebatePctOnEligibleLines > 0) {
        const reb = output.commercialTerms.rebatePctOnEligibleLines;
        effectiveInr = effectiveInr * (1 - reb / 100);
        if (status === "verified") status = "converted";
        formulaSteps.push(`× ${(1 - reb / 100).toFixed(3)} (-${reb}% rebate)`);
      }

      if ((output.commercialTerms.freightAdjustmentPct || 0) > 0) {
        effectiveInr = effectiveInr * freightMult;
        formulaSteps.push(`× ${freightMult.toFixed(3)} (+${output.commercialTerms.freightAdjustmentPct}% freight)`);
      }

      if (toolingSet.has(item.id) && output.commercialTerms.toolingFeePerPcInr > 0) {
        effectiveInr = effectiveInr + output.commercialTerms.toolingFeePerPcInr;
        if (status === "verified") status = "converted";
        formulaSteps.push(`+ ₹${output.commercialTerms.toolingFeePerPcInr.toFixed(2)} tooling`);
      }

      effectiveInr = +effectiveInr.toFixed(2);
      if (extLine.confidence < 0.72 && status === "verified") {
        status = "needs_review";
      }

      cells[item.id] = {
        skuId: item.id,
        rawQuotedText: extLine.rawQuotedText,
        rawUnitPrice: extLine.rawUnitPrice,
        rawCurrency: extLine.rawCurrency,
        rawUom: extLine.rawUom,
        normalizedUnitPriceInr: baseInr,
        effectiveLandedUnitPriceInr: effectiveInr,
        conversionFormula: `${formulaSteps.join(" ")} = ₹${effectiveInr.toFixed(2)}`,
        confidence: extLine.confidence,
        status,
        sourceExcerpt: extLine.sourceExcerpt,
        sourceLocation: extLine.sourceLocation,
        ambiguityNote: extLine.ambiguityNote,
      };
    }

    const durationMs = Date.now() - startedAt;

    const qualityCleared =
      presetBase != null
        ? presetBase.qualityCleared
        : !output.qualitySignals.mandatoryKnockoutFailed &&
          output.qualitySignals.estimatedScore >= rfx.qualityPassThreshold;

    const vendorResult: VendorSubmission = {
      vendorId,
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
      rawSummaryNote: presetBase?.rawSummaryNote ?? `Live uploaded file (${fileName}) parsed by Gemini.`,
      commercialTermsExtracted: {
        currencyQuoted: output.commercialTerms.currencyQuoted,
        paymentTerms: output.commercialTerms.paymentTerms,
        freightClause: output.commercialTerms.freightClause,
        freightAdjustmentPct: output.commercialTerms.freightAdjustmentPct,
        rebateClause: output.commercialTerms.rebateClause,
        rebatePctOnEligibleLines: output.commercialTerms.rebatePctOnEligibleLines,
        toolingFeePerPcNote:
          output.commercialTerms.toolingFeePerPcInr > 0
            ? `₹${output.commercialTerms.toolingFeePerPcInr.toFixed(2)}/pc on ${output.commercialTerms.toolingAppliesToSkus.join(", ")}`
            : "None",
        leadTimeDays: output.commercialTerms.leadTimeDays,
        gstNote: output.commercialTerms.gstNote,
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
        warnings: output.warnings,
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
