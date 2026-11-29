import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStructuredWithFallback } from "@/lib/gemini-runner";
import { RfxDocument, VendorRevisionEntry, VendorSubmission } from "@/lib/types";

export const maxDuration = 60;

const RevisionSchema = z.object({
  summary: z.string(),
  revisedLines: z.array(
    z.object({
      skuId: z.string().describe("Matching SKU ID like SKU-01"),
      newUnitPriceInr: z.number().positive(),
      note: z.string(),
    })
  ),
  newPaymentTerms: z.string().nullable(),
  newPaymentDaysFromGrn: z.number().nullable(),
});

export async function POST(req: Request) {
  try {
    const {
      vendor,
      rfx,
      revisionText,
    }: {
      vendor: VendorSubmission;
      rfx: RfxDocument;
      revisionText: string;
    } = await req.json();

    if (!vendor || !rfx || !revisionText?.trim()) {
      return NextResponse.json(
        { error: "Missing vendor, rfx, or revisionText" },
        { status: 400 }
      );
    }

    const catalogSnippet = rfx.lineItems
      .map((i) => {
        const current = vendor.cells[i.id]?.effectiveLandedUnitPriceInr;
        return `${i.id}: ${i.name} | CurrentLandedINR=${current ?? "NOT_QUOTED"} | LastYrINR=${i.lastYearRateInr}`;
      })
      .join("\n");

    const { output, modelUsed } = await generateStructuredWithFallback({
      schema: RevisionSchema,
      instructions: `You parse mid-RFx vendor revision emails/messages (v2 BAFO updates) and return ONLY the SKUs explicitly revised by the vendor.
If the vendor says "reduce SKU-01 by ₹2,500", compute the new unit price from CurrentLandedINR - 2500. If they state a new absolute rate (e.g. "SKU-01 at ₹80,500"), use that exact rate.`,
      userContent: [
        {
          type: "text",
          text: `VENDOR: ${vendor.vendorName} (${vendor.vendorId})\nCURRENT MATRIX:\n${catalogSnippet}\n\nVENDOR V2 REVISION MESSAGE:\n"${revisionText}"`,
        },
      ],
    });

    const nextVersion = (vendor.revisionVersion ?? 1) + 1;
    const nowIso = new Date().toISOString();
    const nextCells = { ...vendor.cells };
    const newEntries: VendorRevisionEntry[] = [];

    for (const rev of output.revisedLines) {
      const sku = rev.skuId.toUpperCase();
      const prev = nextCells[sku];
      const item = rfx.lineItems.find((i) => i.id === sku);
      if (!item) continue;

      const oldPrice = prev?.effectiveLandedUnitPriceInr ?? null;
      const variancePct =
        item.lastYearRateInr > 0
          ? +(((rev.newUnitPriceInr - item.lastYearRateInr) / item.lastYearRateInr) * 100).toFixed(1)
          : 0;
      const isOutlier = Math.abs(variancePct) > 40;

      nextCells[sku] = {
        skuId: sku,
        rawQuotedText: `v${nextVersion}: ₹${rev.newUnitPriceInr.toLocaleString("en-IN")}`,
        rawUnitPrice: rev.newUnitPriceInr,
        rawCurrency: "INR",
        rawUom: item.standardUom,
        normalizedUnitPriceInr: rev.newUnitPriceInr,
        effectiveLandedUnitPriceInr: rev.newUnitPriceInr,
        nonRebateLandedUnitPriceInr: rev.newUnitPriceInr,
        conversionFormula: `v${nextVersion} revision: ₹${rev.newUnitPriceInr.toLocaleString("en-IN")} (was ${oldPrice != null ? `₹${oldPrice.toLocaleString("en-IN")}` : "N/A"})`,
        confidence: isOutlier ? 0.55 : 0.96,
        status: isOutlier ? "needs_review" : "verified",
        sourceExcerpt: `v${nextVersion} BAFO update: "${revisionText}"`,
        sourceLocation: `Revision v${nextVersion} (${modelUsed})`,
        ambiguityNote: isOutlier
          ? `Outlier Guardrail: ${variancePct}% vs FY25 baseline. ${rev.note}`
          : rev.note,
        outlierVariancePct: isOutlier ? variancePct : null,
      };

      newEntries.push({
        version: nextVersion,
        skuId: sku,
        oldPriceInr: oldPrice,
        newPriceInr: rev.newUnitPriceInr,
        note: rev.note,
        timestamp: nowIso,
      });
    }

    const updatedVendor: VendorSubmission = {
      ...vendor,
      revisionVersion: nextVersion,
      revisionHistory: [...(vendor.revisionHistory ?? []), ...newEntries],
      commercialTermsExtracted: {
        ...vendor.commercialTermsExtracted,
        paymentTerms: output.newPaymentTerms ?? vendor.commercialTermsExtracted.paymentTerms,
        paymentDaysFromGrn:
          output.newPaymentDaysFromGrn ?? vendor.commercialTermsExtracted.paymentDaysFromGrn,
      },
      cells: nextCells,
      extractionMeta: {
        ...vendor.extractionMeta,
        warnings: [
          `v${nextVersion} revision applied (${newEntries.length} SKUs updated): ${output.summary}`,
          ...vendor.extractionMeta.warnings,
        ],
      },
    };

    return NextResponse.json({ vendor: updatedVendor, summary: output.summary });
  } catch (err) {
    console.error("Revision error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse revision" },
      { status: 500 }
    );
  }
}
