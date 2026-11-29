import { INITIAL_RFX, RFX_LINE_ITEMS } from "./rfx-data";
import { INITIAL_ITHW_RFX, ITHW_LINE_ITEMS } from "./ithw-data";
import {
  VENDOR_1_APEX_RATES_INR,
  VENDOR_2_KAVERI_RATES_INR,
  VENDOR_3_DECCAN_RATES_INR,
  VENDOR_4_PACIFIC_RAW,
  VENDOR_QUESTIONNAIRE_SCORES,
  getShreeGaneshDerivedRateInr,
} from "./sample-vendor-rates";
import {
  ITHW_V1_MERIDIAN_RATES_INR,
  ITHW_V2_SAHYADRI_RATES_INR,
  ITHW_V3_DECCAN_RATES_INR,
  ITHW_V4_APEXGLOBAL_RAW,
  ITHW_QUESTIONNAIRE_SCORES,
  getBharatMicroTechDerivedRateInr,
} from "./ithw-vendor-rates";
import { DatasetId, NormalizedQuoteCell, RfxDocument, VendorSubmission } from "./types";

export interface VendorProfilePreset {
  vendorId: string;
  datasetId: DatasetId;
  vendorName: string;
  shortName: string;
  city: string;
  contactPerson: string;
  contactEmail: string;
  channel: string;
  receivedAt: string;
  format: "xlsx" | "pdf" | "docx" | "jpg" | "email";
  fileName: string;
  filePath: string;
  rawSummaryNote: string;
  uglyEdgeTag: string;
}

export const ITHW_VENDOR_PRESETS: VendorProfilePreset[] = [
  {
    vendorId: "V1",
    datasetId: "ithw",
    vendorName: "Meridian TechSystems Pvt. Ltd.",
    shortName: "Meridian Tech",
    city: "Bengaluru, KA",
    contactPerson: "Siddharth Kulkarni",
    contactEmail: "siddharth.k@meridiantech.in",
    channel: "Email Attachment (.xlsx)",
    receivedAt: "2026-11-20T14:22:00+05:30",
    format: "xlsx",
    fileName: "meridian-ithw-quote.xlsx",
    filePath: "/sample-quotes-ithw/meridian-ithw-quote.xlsx",
    rawSummaryNote:
      "3-tab workbook ignoring RFx template headers; formulas in Extended Value; +2.5% insured transit & staging surcharge in Tab 3.",
    uglyEdgeTag: "Off-Template Multi-Tab Excel + Tab-3 Logistics (+2.5%)",
  },
  {
    vendorId: "V2",
    datasetId: "ithw",
    vendorName: "Sahyadri Enterprise IT Solutions",
    shortName: "Sahyadri IT",
    city: "Mumbai, MH",
    contactPerson: "Pranav Kulkarni",
    contactEmail: "enterprise@sahyadri-it.in",
    channel: "Email Attachment (.pdf)",
    receivedAt: "2026-11-21T11:08:00+05:30",
    format: "pdf",
    fileName: "sahyadri-ithw-quote.pdf",
    filePath: "/sample-quotes-ithw/sahyadri-ithw-quote.pdf",
    rawSummaryNote:
      "2-page letterhead PDF; Page 2 footnotes bury -4.0% rebate on SKU-01..14, +₹1,850/unit BIOS imaging fee on SKU-01..08, and +1.5% freight.",
    uglyEdgeTag: "PDF Footnote Rebate (-4%) & BIOS Imaging (+₹1,850)",
  },
  {
    vendorId: "V3",
    datasetId: "ithw",
    vendorName: "Deccan Infotech & Peripherals",
    shortName: "Deccan Infotech",
    city: "Hyderabad, TS",
    contactPerson: "Kavitha Nair",
    contactEmail: "kavitha@deccaninfotech.in",
    channel: "Email Attachment (.docx)",
    receivedAt: "2026-11-23T16:45:00+05:30",
    format: "docx",
    fileName: "deccan-infotech-proposal.docx",
    filePath: "/sample-quotes-ithw/deccan-infotech-proposal.docx",
    rawSummaryNote:
      "Commercial rates written inside narrative Word paragraphs (FOR destination, 0% extra freight); omits 3 specialty SKUs (27/30 quoted).",
    uglyEdgeTag: "Narrative Prose Word Doc + Partial Quote (27/30)",
  },
  {
    vendorId: "V4",
    datasetId: "ithw",
    vendorName: "Apex Global Hardware Direct",
    shortName: "Apex Global",
    city: "Singapore / Chennai Bonded",
    contactPerson: "R. Subramanian",
    contactEmail: "exports@apexglobalhw.com",
    channel: "WhatsApp / Mobile Photo (.jpg)",
    receivedAt: "2026-11-25T19:15:00+05:30",
    format: "jpg",
    fileName: "apex-global-ratecard-angled.jpg",
    filePath: "/sample-quotes-ithw/apex-global-ratecard-angled.jpg",
    rawSummaryNote:
      "Angled phone snapshot in USD + mixed UOMs ('per carton 10 units', 'per tray 20 units', 'per lot 50 units'). Failed mandatory MAF & BIS CRS.",
    uglyEdgeTag: "Angled Photo + USD + UOM Mismatch + MAF/BIS Fail",
  },
  {
    vendorId: "V5",
    datasetId: "ithw",
    vendorName: "Bharat MicroTech Distributors",
    shortName: "Bharat MicroTech",
    city: "New Delhi, NCR",
    contactPerson: "Manish Bansal",
    contactEmail: "manish.bansal@bharatmicrotech.in",
    channel: "Plain-Text Email Reply",
    receivedAt: "2026-11-26T18:10:00+05:30",
    format: "email",
    fileName: "bharat-microtech-email.txt",
    filePath: "/sample-quotes-ithw/bharat-microtech-email.txt",
    rawSummaryNote:
      "Email: '4% below last year on lines 1-6, ₹1,200 off last year on lines 7-14, rest same as last year, freight ~3.5%, Net 15 advance'. MAF expired.",
    uglyEdgeTag: "Terse Email (Relative Formulas + 'Last Year') + MAF Fail",
  },
];

export const VENDOR_PRESETS: VendorProfilePreset[] = [
  {
    vendorId: "V1",
    datasetId: "packaging",
    vendorName: "Apex Corrugated Industries",
    shortName: "Apex Corrugated",
    city: "Pune, MH",
    contactPerson: "Vikramaditya Rao",
    contactEmail: "vikram.rao@apexcorrugated.in",
    channel: "Email Attachment (.xlsx)",
    receivedAt: "2026-11-20T14:22:00+05:30",
    format: "xlsx",
    fileName: "apex-corrugated-quote.xlsx",
    filePath: "/sample-quotes/apex-corrugated-quote.xlsx",
    rawSummaryNote:
      "3-tab workbook ignoring RFx template headers; formulas in subtotal; +4.0% freight surcharge hidden in Tab 3 'Freight Matrix'.",
    uglyEdgeTag: "Off-Template Multi-Tab Excel + Tab-3 Freight",
  },
  {
    vendorId: "V2",
    datasetId: "packaging",
    vendorName: "Kaveri Packaging Solutions Pvt. Ltd.",
    shortName: "Kaveri Packaging",
    city: "Bengaluru, KA",
    contactPerson: "Meenakshi Sundaram",
    contactEmail: "bids@kaveripack.co.in",
    channel: "Email Attachment (.pdf)",
    receivedAt: "2026-11-21T11:08:00+05:30",
    format: "pdf",
    fileName: "kaveri-packaging-quote.pdf",
    filePath: "/sample-quotes/kaveri-packaging-quote.pdf",
    rawSummaryNote:
      "2-page letterhead PDF; Page 2 footnotes bury a 3.5% volume rebate on Lines 1-16, ₹1.20/pc tooling on SKU-04/07/19, and +2.0% freight.",
    uglyEdgeTag: "PDF Footnote Rebate (-3.5%) & Tooling (+₹1.20)",
  },
  {
    vendorId: "V3",
    datasetId: "packaging",
    vendorName: "Deccan Box & Craft Pvt. Ltd.",
    shortName: "Deccan Box",
    city: "Hyderabad, TS",
    contactPerson: "Ananya Deshmukh",
    contactEmail: "ananya@deccanbox.in",
    channel: "Email Attachment (.docx)",
    receivedAt: "2026-11-23T16:45:00+05:30",
    format: "docx",
    fileName: "deccan-box-proposal.docx",
    filePath: "/sample-quotes/deccan-box-proposal.docx",
    rawSummaryNote:
      "Commercial rates written inside narrative Word paragraphs (FOR destination, 0% freight extra); omits 3 specialty export SKUs (27/30 quoted).",
    uglyEdgeTag: "Narrative Prose Word Doc + Partial Quote (27/30)",
  },
  {
    vendorId: "V4",
    datasetId: "packaging",
    vendorName: "Pacific Rim PackTech Pte",
    shortName: "Pacific Rim",
    city: "Chennai Port / Import",
    contactPerson: "K. Natarajan",
    contactEmail: "exports@pacificrimpack.com",
    channel: "WhatsApp / Mobile Photo (.jpg)",
    receivedAt: "2026-11-25T19:15:00+05:30",
    format: "jpg",
    fileName: "pacific-rim-ratecard-angled.jpg",
    filePath: "/sample-quotes/pacific-rim-ratecard-angled.jpg",
    rawSummaryNote:
      "Angled phone snapshot of printed rate card in USD + mixed UOMs ('per 100 pcs', 'per case 24 rolls'). Failed mandatory BST COA knockout.",
    uglyEdgeTag: "Angled Photo + USD + UOM Mismatch + Quality Fail",
  },
  {
    vendorId: "V5",
    datasetId: "packaging",
    vendorName: "Shree Ganesh Mill & Boards",
    shortName: "Shree Ganesh",
    city: "Vapi, GJ",
    contactPerson: "Rajesh Mehta",
    contactEmail: "rajesh.mehta@shreeganeshboards.com",
    channel: "Plain-Text Email Reply",
    receivedAt: "2026-11-26T17:42:00+05:30",
    format: "email",
    fileName: "shree-ganesh-email.txt",
    filePath: "/sample-quotes/shree-ganesh-email.txt",
    rawSummaryNote:
      "Unstructured email: '₹42/kg for 5-ply, 38 for 3-ply, rest same as last year, freight extra ~5.5%, Net 15 advance'. BST lab unavailable 60 days.",
    uglyEdgeTag: "Terse Email (₹/kg + 'Last Year') + Quality Fail",
  },
];

export function getPresetsForDataset(datasetId: DatasetId): VendorProfilePreset[] {
  return datasetId === "ithw" ? ITHW_VENDOR_PRESETS : VENDOR_PRESETS;
}

export function getRfxForDataset(datasetId: DatasetId): RfxDocument {
  return datasetId === "ithw"
    ? INITIAL_ITHW_RFX
    : { ...INITIAL_RFX, datasetId: "packaging" };
}

export function buildEmptyVendorSubmissions(datasetId: DatasetId = "ithw"): VendorSubmission[] {
  const presets = getPresetsForDataset(datasetId);
  const scores =
    datasetId === "ithw" ? ITHW_QUESTIONNAIRE_SCORES : VENDOR_QUESTIONNAIRE_SCORES;

  return presets.map((p) => {
    const q = scores[p.vendorId];
    return {
      vendorId: p.vendorId,
      datasetId,
      vendorName: p.vendorName,
      shortName: p.shortName,
      city: p.city,
      contactPerson: p.contactPerson,
      contactEmail: p.contactEmail,
      channel: p.channel,
      receivedAt: p.receivedAt,
      format: p.format,
      fileName: p.fileName,
      filePath: p.filePath,
      rawSummaryNote: p.rawSummaryNote,
      commercialTermsExtracted: {
        currencyQuoted: "Pending Extraction",
        paymentTerms: "Pending",
        freightClause: "Pending",
        freightAdjustmentPct: 0,
        rebateClause: "Pending",
        rebatePctOnEligibleLines: 0,
        toolingFeePerPcNote: "Pending",
        leadTimeDays: 0,
        gstNote: "Pending",
      },
      questionnaireScore: q.score,
      mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
      qualityCleared: q.qualityCleared,
      questionnaireResponses: q.responses,
      cells: {},
      extractionMeta: {
        mode: "not_extracted",
        modelUsed: null,
        extractedAt: null,
        durationMs: null,
        warnings: [],
      },
    };
  });
}

export function buildVerifiedIthwReferenceSubmissions(): VendorSubmission[] {
  const FX = 84.5;
  return ITHW_VENDOR_PRESETS.map((p) => {
    const q = ITHW_QUESTIONNAIRE_SCORES[p.vendorId];
    const cells: Record<string, NormalizedQuoteCell> = {};

    if (p.vendorId === "V1") {
      for (const item of ITHW_LINE_ITEMS) {
        const base = ITHW_V1_MERIDIAN_RATES_INR[item.id];
        const eff = +(base * 1.025).toFixed(2);
        cells[item.id] = {
          skuId: item.id,
          rawQuotedText: `₹${base.toLocaleString("en-IN")} (${item.standardUom.replace("per ", "").toUpperCase()})`,
          rawUnitPrice: base,
          rawCurrency: "INR",
          rawUom: item.standardUom,
          normalizedUnitPriceInr: base,
          effectiveLandedUnitPriceInr: eff,
          conversionFormula: `₹${base.toLocaleString("en-IN")} ex-warehouse × 1.025 (+2.5% insured transit) = ₹${eff.toLocaleString("en-IN")}`,
          confidence: 0.97,
          status: "verified",
          sourceExcerpt: `Row ${item.lineNumber + 4}: ${item.id} | ${item.name} | ₹${base.toLocaleString("en-IN")}`,
          sourceLocation: `Sheet 'BOM Price Schedule' Row ${item.lineNumber + 4} + Tab 'Logistics & Transit Insurance'`,
          ambiguityNote: null,
        };
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "INR",
          paymentTerms: "Net 45 Days from GRN",
          freightClause: "+2.5% insured PAN-India transit & staging (Tab 3)",
          freightAdjustmentPct: 2.5,
          rebateClause: "None",
          rebatePctOnEligibleLines: 0,
          toolingFeePerPcNote: "None",
          leadTimeDays: 4,
          gstNote: "18% GST extra",
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: ["Tab 3 insured transit & staging surcharge (+2.5%) applied to BOM rates."],
        },
      };
    }

    if (p.vendorId === "V2") {
      for (const item of ITHW_LINE_ITEMS) {
        const base = ITHW_V2_SAHYADRI_RATES_INR[item.id];
        const isRebate = item.lineNumber <= 14;
        const imaging = item.lineNumber <= 8 ? 1850 : 0;
        const afterRebate = isRebate ? base * 0.96 : base;
        const eff = +(afterRebate * 1.015 + imaging).toFixed(2);
        const nonRebateEff = +(base * 1.015 + imaging).toFixed(2);
        const parts = [`₹${base.toLocaleString("en-IN")}`];
        if (isRebate) parts.push("× 0.96 (-4.0% vol discount)");
        parts.push("× 1.015 (+1.5% freight)");
        if (imaging > 0) parts.push("+ ₹1,850 BIOS imaging");
        cells[item.id] = {
          skuId: item.id,
          rawQuotedText: `INR ${base.toLocaleString("en-IN")} ${item.standardUom}`,
          rawUnitPrice: base,
          rawCurrency: "INR",
          rawUom: item.standardUom,
          normalizedUnitPriceInr: base,
          effectiveLandedUnitPriceInr: eff,
          nonRebateLandedUnitPriceInr: nonRebateEff,
          conversionFormula: `${parts.join(" ")} = ₹${eff.toLocaleString("en-IN")}`,
          confidence: 0.95,
          status: isRebate || imaging > 0 ? "converted" : "verified",
          sourceExcerpt: `${item.id} | ${item.name} | INR ${base.toLocaleString("en-IN")} (Footnote: ${isRebate ? "-4% rebate" : "standard"}${imaging > 0 ? ", +₹1,850 imaging" : ""})`,
          sourceLocation: item.lineNumber <= 19 ? "PDF Page 1 + Page 2 Footnotes" : "PDF Page 2 + Footnotes",
          ambiguityNote: imaging > 0
            ? "Page 2 Footnote #1 (-4% rebate) & Footnote #2 (+₹1,850/unit Autopilot BIOS imaging) applied."
            : isRebate
              ? "Page 2 Footnote #1 (-4.0% annual volume rebate on SKU-01..14) applied."
              : null,
        };
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "INR",
          paymentTerms: "Net 45 Days",
          paymentDaysFromGrn: 45,
          freightClause: "+1.5% blended insured logistics (Free Mumbai, BLR/GGN extra)",
          freightAdjustmentPct: 1.5,
          rebateClause: "4.0% annual volume discount on SKU-01..14 (off-take ≥ ₹2.0 Cr/yr)",
          rebatePctOnEligibleLines: 4.0,
          rebateMinThresholdInr: 20_000_000,
          toolingFeePerPcNote: "₹1,850/unit BIOS imaging & asset tagging on SKU-01..08",
          leadTimeDays: 4,
          gstNote: "18% GST extra",
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: [
            "Page 2 footnote rebate (-4.0% on lines 1–14) & BIOS imaging fee (+₹1,850 on lines 1–8) factored into landed cost.",
          ],
        },
      };
    }

    if (p.vendorId === "V3") {
      for (const item of ITHW_LINE_ITEMS) {
        const rate = ITHW_V3_DECCAN_RATES_INR[item.id];
        if (rate == null) {
          cells[item.id] = {
            skuId: item.id,
            rawQuotedText: null,
            rawUnitPrice: null,
            rawCurrency: null,
            rawUom: null,
            normalizedUnitPriceInr: null,
            effectiveLandedUnitPriceInr: null,
            conversionFormula: "Not quoted by vendor (explicitly excluded in Section 5).",
            confidence: 0.99,
            status: "missing",
            sourceExcerpt: "IMPORTANT EXCLUSION NOTE: Deccan Infotech is NOT quoting SKU-22, SKU-27, and SKU-30.",
            sourceLocation: "Word Doc Section 5",
            ambiguityNote: "Partial quote: 27/30 lines covered. Imputed at FY25 baseline for fair basket comparison.",
          };
        } else {
          const isDrift = item.id === "SKU-04";
          cells[item.id] = {
            skuId: item.id,
            rawQuotedText: `₹${rate.toLocaleString("en-IN")} ${item.standardUom}`,
            rawUnitPrice: rate,
            rawCurrency: "INR",
            rawUom: item.standardUom,
            normalizedUnitPriceInr: rate,
            effectiveLandedUnitPriceInr: rate,
            conversionFormula: `₹${rate.toLocaleString("en-IN")} FOR Destination (0% extra freight)`,
            confidence: isDrift ? 0.85 : 0.95,
            status: isDrift ? "needs_review" : "verified",
            sourceExcerpt: isDrift
              ? `Prose paragraph: "SKU-04 (14\\" Sales & Ops Laptop — NOTE: quoted with 1-Yr Carry-In Depot Warranty instead of 3-Yr NBD Onsite) at ₹${rate.toLocaleString("en-IN")}/unit"`
              : `Prose paragraph: "${item.id} ... at ₹${rate.toLocaleString("en-IN")} ${item.standardUom}"`,
            sourceLocation: `Word Doc Section ${item.lineNumber <= 8 ? 2 : item.lineNumber <= 16 ? 3 : 4}`,
            ambiguityNote: isDrift
              ? "Spec Drift detected: Quoted 1-Yr Carry-In Depot Warranty instead of RFx-required 3-Yr NBD Onsite."
              : null,
            specMismatchNote: isDrift
              ? "1-Yr Carry-In Depot Warranty vs RFx 3-Yr NBD Onsite"
              : null,
          };
        }
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "INR",
          paymentTerms: "Net 45 Days from GRN",
          freightClause: "FOR Destination (insured freight included, 0% surcharge)",
          freightAdjustmentPct: 0,
          rebateClause: "None",
          rebatePctOnEligibleLines: 0,
          toolingFeePerPcNote: "None",
          leadTimeDays: 6,
          gstNote: "18% GST extra",
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: ["Partial quote: only 27 of 30 lines quoted (SKU-22, SKU-27, SKU-30 omitted)."],
        },
      };
    }

    if (p.vendorId === "V4") {
      for (const item of ITHW_LINE_ITEMS) {
        const raw = ITHW_V4_APEXGLOBAL_RAW[item.id];
        const norm = +((raw.rawUsd / raw.divisor) * FX).toFixed(2);
        cells[item.id] = {
          skuId: item.id,
          rawQuotedText: `$${raw.rawUsd.toFixed(2)} USD ${raw.uomLabel}`,
          rawUnitPrice: raw.rawUsd,
          rawCurrency: "USD",
          rawUom: raw.uomLabel,
          normalizedUnitPriceInr: norm,
          effectiveLandedUnitPriceInr: norm,
          conversionFormula: `$${raw.rawUsd.toFixed(2)} ÷ ${raw.divisor} × ₹${FX.toFixed(2)}/USD = ₹${norm.toLocaleString("en-IN")}`,
          confidence: 0.89,
          status: "converted",
          sourceExcerpt: `${item.id} | ${item.name} | ${raw.uomLabel} | $${raw.rawUsd.toFixed(2)} USD`,
          sourceLocation: "Angled Photo Rate Card (OCR + Vision)",
          ambiguityNote:
            raw.divisor > 1
              ? `Normalized from ${raw.uomLabel} & USD @ ₹${FX.toFixed(2)}. Note: Vendor failed mandatory OEM MAF & BIS CRS.`
              : `Converted from USD @ ₹${FX.toFixed(2)}. Note: Vendor failed mandatory OEM MAF & BIS CRS.`,
        };
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "USD (Converted @ ₹84.50)",
          paymentTerms: "LC / 50% Advance + 50% BL",
          paymentDaysFromGrn: -30,
          freightClause: "CIF Chennai / BLR Airport (16–20 day import clearance)",
          freightAdjustmentPct: 0,
          rebateClause: "None",
          rebatePctOnEligibleLines: 0,
          toolingFeePerPcNote: "None",
          leadTimeDays: 18,
          gstNote: "Customs IGST / carry-in warranty",
          importCustomsDutyPct: 7.5,
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: [
            "Quoted in USD & mixed UOMs ('per carton 10 units', 'per tray 20 units', 'per lot 50 units') from angled photo.",
            "MANDATORY KNOCKOUT FAILED: No India OEM MAF Letter and no BIS CRS / E-Waste EPR.",
          ],
        },
      };
    }

    // V5: Bharat MicroTech terse email
    for (const item of ITHW_LINE_ITEMS) {
      const derived = getBharatMicroTechDerivedRateInr(item.id);
      const eff = +(derived.exWorksInr * 1.035).toFixed(2);
      cells[item.id] = {
        skuId: item.id,
        rawQuotedText:
          derived.method === "pct_off_last_year"
            ? "-4% vs last year"
            : derived.method === "flat_off_last_year"
              ? "-₹1,200 vs last year"
              : "Same as last year",
        rawUnitPrice: derived.exWorksInr,
        rawCurrency: "INR",
        rawUom: item.standardUom,
        normalizedUnitPriceInr: derived.exWorksInr,
        effectiveLandedUnitPriceInr: eff,
        conversionFormula: `${derived.formula} × 1.035 (+3.5% est. freight) = ₹${eff.toLocaleString("en-IN")}`,
        confidence: 0.74,
        status: "assumed",
        sourceExcerpt:
          derived.method === "pct_off_last_year"
            ? `"Laptops & Workstations (lines 1 to 6): 4% below your last-year rate" + "~3.5% freight"`
            : derived.method === "flat_off_last_year"
              ? `"Lines 7 to 14: ₹1,200 flat off last year per unit" + "~3.5% freight"`
              : `"SKU-15 to SKU-30: same as last year rates" + "~3.5% freight"`,
        sourceLocation: "Plain-Text Email Body",
        ambiguityNote:
          "Derived from FY25-26 baseline + 3.5% estimated freight; OEM Gold MAF expired/unverified & Net 15 advance.",
      };
    }
    return {
      ...p,
      commercialTermsExtracted: {
        currencyQuoted: "INR",
        paymentTerms: "Net 15 Advance (Working Capital Penalty)",
        paymentDaysFromGrn: -15,
        freightClause: "Insured freight extra at actuals (~3.5% blended estimate)",
        freightAdjustmentPct: 3.5,
        rebateClause: "None",
        rebatePctOnEligibleLines: 0,
        toolingFeePerPcNote: "None",
        leadTimeDays: 5,
        gstNote: "18% GST extra",
      },
      questionnaireScore: q.score,
      mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
      qualityCleared: q.qualityCleared,
      questionnaireResponses: q.responses,
      cells,
      extractionMeta: {
        mode: "cached_baseline",
        modelUsed: "reference-baseline",
        extractedAt: new Date().toISOString(),
        durationMs: 0,
        warnings: [
          "Resolved relative email rules (-4%, -₹1,200, last year) against FY25-26 baseline + 3.5% est. freight.",
          "MANDATORY KNOCKOUT FAILED: OEM Gold MAF under renewal (not attached) & Net 15 advance.",
        ],
      },
    };
  });
}

// Preserved Corrugated Packaging reference snapshot
export function buildVerifiedReferenceSubmissions(
  datasetId: DatasetId = "ithw"
): VendorSubmission[] {
  if (datasetId === "ithw") {
    return buildVerifiedIthwReferenceSubmissions();
  }
  const FX = 84.5;
  return VENDOR_PRESETS.map((p) => {
    const q = VENDOR_QUESTIONNAIRE_SCORES[p.vendorId];
    const cells: Record<string, NormalizedQuoteCell> = {};

    if (p.vendorId === "V1") {
      for (const item of RFX_LINE_ITEMS) {
        const base = VENDOR_1_APEX_RATES_INR[item.id];
        const eff = +(base * 1.04).toFixed(2);
        cells[item.id] = {
          skuId: item.id,
          rawQuotedText: `₹${base.toFixed(2)} (${item.standardUom.replace("per ", "").toUpperCase()})`,
          rawUnitPrice: base,
          rawCurrency: "INR",
          rawUom: item.standardUom,
          normalizedUnitPriceInr: base,
          effectiveLandedUnitPriceInr: eff,
          conversionFormula: `₹${base.toFixed(2)} ex-works × 1.04 (+4.0% Freight Matrix) = ₹${eff.toFixed(2)}`,
          confidence: 0.97,
          status: "verified",
          sourceExcerpt: `Row ${item.lineNumber + 4}: ${item.id} | ${item.name} | ₹${base.toFixed(2)}`,
          sourceLocation: `Sheet 'Master Price Sheet' Row ${item.lineNumber + 4} + Tab 'Freight Matrix'`,
          ambiguityNote: null,
        };
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "INR",
          paymentTerms: "Net 45 Days from GRN",
          freightClause: "+4.0% blended PAN-India freight surcharge (Sheet 'Freight Matrix')",
          freightAdjustmentPct: 4.0,
          rebateClause: "None",
          rebatePctOnEligibleLines: 0,
          toolingFeePerPcNote: "None",
          leadTimeDays: 4,
          gstNote: "18% GST extra",
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: ["Tab 3 freight surcharge (+4.0%) applied to all Ex-Works rates."],
        },
      };
    }

    if (p.vendorId === "V2") {
      for (const item of RFX_LINE_ITEMS) {
        const base = VENDOR_2_KAVERI_RATES_INR[item.id];
        const isRebate = item.lineNumber <= 16;
        const tooling = ["SKU-04", "SKU-07", "SKU-19"].includes(item.id) ? 1.2 : 0;
        const afterRebate = isRebate ? base * (1 - 0.035) : base;
        const eff = +(afterRebate * 1.02 + tooling).toFixed(2);
        const nonRebateEff = +(base * 1.02 + tooling).toFixed(2);
        const parts = [`₹${base.toFixed(2)}`];
        if (isRebate) parts.push("× 0.965 (-3.5% vol discount)");
        parts.push("× 1.02 (+2.0% freight)");
        if (tooling > 0) parts.push("+ ₹1.20 tooling");
        cells[item.id] = {
          skuId: item.id,
          rawQuotedText: `INR ${base.toFixed(2)} ${item.standardUom}`,
          rawUnitPrice: base,
          rawCurrency: "INR",
          rawUom: item.standardUom,
          normalizedUnitPriceInr: base,
          effectiveLandedUnitPriceInr: eff,
          nonRebateLandedUnitPriceInr: nonRebateEff,
          conversionFormula: `${parts.join(" ")} = ₹${eff.toFixed(2)}`,
          confidence: 0.94,
          status: isRebate || tooling > 0 ? "converted" : "verified",
          sourceExcerpt: `${item.id} | ${item.name} | INR ${base.toFixed(2)}`,
          sourceLocation: item.lineNumber <= 19 ? "PDF Page 1 + Page 2 Footnotes" : "PDF Page 2 + Footnotes",
          ambiguityNote: isRebate
            ? "3.5% volume rebate buried in Page 2 Footnote #1 (contingent on ≥₹75L/qtr offtake)."
            : tooling > 0
              ? "₹1.20/pc die-cut tooling surcharge buried in Page 2 Footnote #2."
              : null,
        };
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "INR",
          paymentTerms: "Net 45 Days",
          paymentDaysFromGrn: 45,
          freightClause: "+2.0% blended freight across Bhiwandi & Manesar (Free BLR)",
          freightAdjustmentPct: 2.0,
          rebateClause: "3.5% annual volume discount on SKU-01..16 (off-take ≥ ₹75L/qtr)",
          rebatePctOnEligibleLines: 3.5,
          rebateMinThresholdInr: 30_000_000,
          toolingFeePerPcNote: "₹1.20/pc extra on SKU-04, SKU-07, SKU-19",
          leadTimeDays: 4,
          gstNote: "18% GST extra",
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: [
            "Page 2 footnote rebate (-3.5% on lines 1–16) & die-cut tooling (+₹1.20 on SKU-04/07/19) factored into landed cost.",
          ],
        },
      };
    }

    if (p.vendorId === "V3") {
      for (const item of RFX_LINE_ITEMS) {
        const rate = VENDOR_3_DECCAN_RATES_INR[item.id];
        if (rate == null) {
          cells[item.id] = {
            skuId: item.id,
            rawQuotedText: null,
            rawUnitPrice: null,
            rawCurrency: null,
            rawUom: null,
            normalizedUnitPriceInr: null,
            effectiveLandedUnitPriceInr: null,
            conversionFormula: "Not quoted by vendor (explicitly excluded in Section 5).",
            confidence: 0.99,
            status: "missing",
            sourceExcerpt: "IMPORTANT EXCLUSION NOTE: Deccan Box is NOT quoting SKU-24, SKU-28, and SKU-30.",
            sourceLocation: "Word Doc Section 5",
            ambiguityNote: "Partial quote: 27/30 lines covered. Imputed at baseline for full-basket comparison.",
          };
        } else {
          const isDrift = item.id === "SKU-04";
          cells[item.id] = {
            skuId: item.id,
            rawQuotedText: `₹${rate.toFixed(2)} ${item.standardUom}`,
            rawUnitPrice: rate,
            rawCurrency: "INR",
            rawUom: item.standardUom,
            normalizedUnitPriceInr: rate,
            effectiveLandedUnitPriceInr: rate,
            conversionFormula: `₹${rate.toFixed(2)} FOR Destination (0% extra freight)`,
            confidence: isDrift ? 0.85 : 0.95,
            status: isDrift ? "needs_review" : "verified",
            sourceExcerpt: isDrift
              ? `Prose paragraph: "SKU-04 (20x16x14\\" Die-Cut Export — NOTE: offered in 150 GSM semi-virgin liner instead of 180 GSM moisture-barrier virgin kraft) is quoted at ₹${rate.toFixed(2)}/box"`
              : `Prose paragraph: "${item.id} ... at ₹${rate.toFixed(2)} ${item.standardUom}"`,
            sourceLocation: `Word Doc Section ${item.lineNumber <= 8 ? 2 : item.lineNumber <= 16 ? 3 : item.lineNumber <= 23 ? 4 : 5}`,
            ambiguityNote: isDrift
              ? "Spec Drift detected: Offered 150 GSM semi-virgin liner instead of RFx 180 GSM moisture-barrier virgin kraft."
              : null,
            specMismatchNote: isDrift
              ? "150 GSM semi-virgin liner vs RFx 180 GSM virgin kraft"
              : null,
          };
        }
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "INR",
          paymentTerms: "Net 45 Days from GRN",
          freightClause: "FOR Destination (freight included, 0% surcharge)",
          freightAdjustmentPct: 0,
          rebateClause: "None",
          rebatePctOnEligibleLines: 0,
          toolingFeePerPcNote: "None",
          leadTimeDays: 5,
          gstNote: "18% GST extra",
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: ["Partial quote: only 27 of 30 lines quoted (SKU-24, SKU-28, SKU-30 omitted)."],
        },
      };
    }

    if (p.vendorId === "V4") {
      for (const item of RFX_LINE_ITEMS) {
        const raw = VENDOR_4_PACIFIC_RAW[item.id];
        const norm = +((raw.rawUsd / raw.divisor) * FX).toFixed(2);
        cells[item.id] = {
          skuId: item.id,
          rawQuotedText: `$${raw.rawUsd.toFixed(2)} USD ${raw.uomLabel}`,
          rawUnitPrice: raw.rawUsd,
          rawCurrency: "USD",
          rawUom: raw.uomLabel,
          normalizedUnitPriceInr: norm,
          effectiveLandedUnitPriceInr: norm,
          conversionFormula: `$${raw.rawUsd.toFixed(2)} ÷ ${raw.divisor} × ₹${FX.toFixed(2)}/USD = ₹${norm.toFixed(2)}`,
          confidence: 0.88,
          status: "converted",
          sourceExcerpt: `${item.id} | ${item.name} | ${raw.uomLabel} | $${raw.rawUsd.toFixed(2)} USD`,
          sourceLocation: "Angled Photo Rate Card (OCR + Vision)",
          ambiguityNote:
            raw.divisor > 1
              ? `Normalized from ${raw.uomLabel} and USD @ ₹${FX.toFixed(2)}. Note: Vendor failed mandatory BST COA.`
              : `Converted from USD @ ₹${FX.toFixed(2)}. Note: Vendor failed mandatory BST COA.`,
        };
      }
      return {
        ...p,
        commercialTermsExtracted: {
          currencyQuoted: "USD (Converted @ ₹84.50)",
          paymentTerms: "LC / 50% Advance + 50% BL",
          paymentDaysFromGrn: -30,
          freightClause: "CIF Chennai / Nhava Sheva (inland haulage unclear)",
          freightAdjustmentPct: 0,
          rebateClause: "None",
          rebatePctOnEligibleLines: 0,
          toolingFeePerPcNote: "None",
          leadTimeDays: 16,
          gstNote: "Import IGST/duty note ambiguous",
          importCustomsDutyPct: 7.5,
        },
        questionnaireScore: q.score,
        mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
        qualityCleared: q.qualityCleared,
        questionnaireResponses: q.responses,
        cells,
        extractionMeta: {
          mode: "cached_baseline",
          modelUsed: "reference-baseline",
          extractedAt: new Date().toISOString(),
          durationMs: 0,
          warnings: [
            "Quoted in USD & mixed UOMs ('per 100 pcs', 'per case') from angled photo.",
            "MANDATORY KNOCKOUT FAILED: No batch BST COA; 14–18 day import lead time.",
          ],
        },
      };
    }

    for (const item of RFX_LINE_ITEMS) {
      const derived = getShreeGaneshDerivedRateInr(item.id);
      const eff = +(derived.exWorksInr * 1.055).toFixed(2);
      cells[item.id] = {
        skuId: item.id,
        rawQuotedText:
          derived.method === "5ply_kg"
            ? "₹42/kg (5-ply)"
            : derived.method === "3ply_kg"
              ? "₹38/kg (3-ply)"
              : "Same as last year",
        rawUnitPrice:
          derived.method === "5ply_kg"
            ? 42
            : derived.method === "3ply_kg"
              ? 38
              : item.lastYearRateInr,
        rawCurrency: "INR",
        rawUom: derived.method === "last_year" ? item.standardUom : "per kg",
        normalizedUnitPriceInr: derived.exWorksInr,
        effectiveLandedUnitPriceInr: eff,
        conversionFormula: `${derived.formula} × 1.055 (+5.5% est. freight) = ₹${eff.toFixed(2)}`,
        confidence: derived.method === "last_year" ? 0.72 : 0.78,
        status: "assumed",
        sourceExcerpt:
          derived.method === "5ply_kg"
            ? `"₹42/kg for the 5-ply cartons (lines 1 to 8)" + "Freight extra at actuals (~5.5%)"`
            : derived.method === "3ply_kg"
              ? `"38 for the 3-ply boxes (lines 9 to 16)" + "Freight extra at actuals (~5.5%)"`
              : `"Rest of the items (SKU-17 to SKU-30) same as last year rates" + "~5.5% freight"`,
        sourceLocation: "Plain-Text Email Body",
        ambiguityNote:
          derived.method === "last_year"
            ? "Assumed FY25-26 baseline price + 5.5% estimated freight (verify actuals & Net 15 advance)."
            : `Converted from ₹/kg using RFx nominal weight (${item.weightKg} kg) + 5.5% estimated freight.`,
      };
    }
    return {
      ...p,
      commercialTermsExtracted: {
        currencyQuoted: "INR",
        paymentTerms: "Net 15 Advance (Working Capital Penalty)",
        paymentDaysFromGrn: -15,
        freightClause: "Freight extra at actuals from Vapi (~5.5% blended estimate)",
        freightAdjustmentPct: 5.5,
        rebateClause: "None",
        rebatePctOnEligibleLines: 0,
        toolingFeePerPcNote: "None",
        leadTimeDays: 5,
        gstNote: "18% GST extra",
      },
      questionnaireScore: q.score,
      mandatoryKnockoutFailed: q.mandatoryKnockoutFailed,
      qualityCleared: q.qualityCleared,
      questionnaireResponses: q.responses,
      cells,
      extractionMeta: {
        mode: "cached_baseline",
        modelUsed: "reference-baseline",
        extractedAt: new Date().toISOString(),
        durationMs: 0,
        warnings: [
          "Converted ₹42/kg (5-ply) and ₹38/kg (3-ply) using RFx nominal box weights; lines 17–30 resolved from FY25-26 baseline.",
          "Freight (~5.5%) is estimated at actuals; MANDATORY KNOCKOUT FAILED (BST machine under calibration for 60 days).",
        ],
      },
    };
  });
}
