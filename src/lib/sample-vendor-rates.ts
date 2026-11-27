import { RFX_LINE_ITEMS } from "./rfx-data";
import { VendorQuestionnaireResponse } from "./types";

// Base unit rates (before vendor-level freight/rebate/tooling adjustments)
// Designed with realistic Indian packaging procurement economics (~₹4.16 Cr baseline).

export const VENDOR_1_APEX_RATES_INR: Record<string, number> = {
  "SKU-01": 50.8,
  "SKU-02": 80.5,
  "SKU-03": 40.9,
  "SKU-04": 67.2,
  "SKU-05": 71.8,
  "SKU-06": 38.6,
  "SKU-07": 69.5,
  "SKU-08": 30.2,
  "SKU-09": 15.1,
  "SKU-10": 11.3,
  "SKU-11": 18.4,
  "SKU-12": 19.0,
  "SKU-13": 7.35,
  "SKU-14": 23.6,
  "SKU-15": 12.8,
  "SKU-16": 16.2,
  "SKU-17": 19.4,
  "SKU-18": 6.25,
  "SKU-19": 15.3,
  "SKU-20": 855.0,
  "SKU-21": 82.0,
  "SKU-22": 17.0,
  "SKU-23": 14.1,
  "SKU-24": 17.8, // Strong on export liners
  "SKU-25": 32.8,
  "SKU-26": 225.0,
  "SKU-27": 1030.0,
  "SKU-28": 169.0,
  "SKU-29": 430.0,
  "SKU-30": 10.3,
};

// Kaveri PDF: base prices before 3.5% rebate on lines 1-16, +1.20/pc tooling on SKU-04/07/19, +2% blended freight
export const VENDOR_2_KAVERI_RATES_INR: Record<string, number> = {
  "SKU-01": 50.2,
  "SKU-02": 79.8,
  "SKU-03": 40.4,
  "SKU-04": 66.5, // +1.20 tooling
  "SKU-05": 71.2,
  "SKU-06": 39.2,
  "SKU-07": 68.5, // +1.20 tooling
  "SKU-08": 30.8,
  "SKU-09": 14.6,
  "SKU-10": 10.95,
  "SKU-11": 17.9,
  "SKU-12": 18.8,
  "SKU-13": 7.15,
  "SKU-14": 23.4,
  "SKU-15": 12.6,
  "SKU-16": 15.8,
  "SKU-17": 19.9,
  "SKU-18": 6.45,
  "SKU-19": 15.1, // +1.20 tooling
  "SKU-20": 880.0,
  "SKU-21": 85.0,
  "SKU-22": 17.6,
  "SKU-23": 14.4,
  "SKU-24": 18.6,
  "SKU-25": 34.2,
  "SKU-26": 232.0,
  "SKU-27": 1065.0,
  "SKU-28": 176.0,
  "SKU-29": 442.0,
  "SKU-30": 10.8,
};

// Deccan DOCX: narrative prose, FOR destination (0% freight extra), ONLY 27 of 30 lines (omits SKU-24, SKU-28, SKU-30)
export const VENDOR_3_DECCAN_RATES_INR: Record<string, number | null> = {
  "SKU-01": 51.9,
  "SKU-02": 82.4,
  "SKU-03": 41.2,
  "SKU-04": 68.9,
  "SKU-05": 72.1,
  "SKU-06": 37.9, // Competitive on cold-chain
  "SKU-07": 70.4,
  "SKU-08": 29.8, // Competitive on inner master
  "SKU-09": 15.4,
  "SKU-10": 11.4,
  "SKU-11": 18.7,
  "SKU-12": 18.6, // Competitive
  "SKU-13": 7.45,
  "SKU-14": 22.9, // Competitive
  "SKU-15": 12.4, // Competitive
  "SKU-16": 16.5,
  "SKU-17": 18.4, // Very strong on partitions/pads/rolls
  "SKU-18": 5.95,
  "SKU-19": 14.8,
  "SKU-20": 835.0,
  "SKU-21": 79.5,
  "SKU-22": 16.3,
  "SKU-23": 13.6,
  "SKU-24": null, // Missing!
  "SKU-25": 33.9,
  "SKU-26": 221.0,
  "SKU-27": 1015.0,
  "SKU-28": null, // Missing!
  "SKU-29": 425.0,
  "SKU-30": null, // Missing!
};

// Pacific Rim Angled Photo: USD pricing + non-standard UOMs (per 100 pcs for boxes/pieces/pads, per case of 24/12/4 rolls)
// FX = 84.50 INR/USD. Quality FAILED (61/100, no BST COA).
export const VENDOR_4_PACIFIC_RAW: Record<
  string,
  { rawUsd: number; uomLabel: string; divisor: number }
> = {
  "SKU-01": { rawUsd: 55.0, uomLabel: "per 100 pcs", divisor: 100 }, // ₹46.48/box
  "SKU-02": { rawUsd: 89.0, uomLabel: "per 100 pcs", divisor: 100 }, // ₹75.21/box
  "SKU-03": { rawUsd: 44.5, uomLabel: "per 100 pcs", divisor: 100 }, // ₹37.60/box
  "SKU-04": { rawUsd: 73.5, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-05": { rawUsd: 79.0, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-06": { rawUsd: 42.0, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-07": { rawUsd: 76.0, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-08": { rawUsd: 33.0, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-09": { rawUsd: 16.2, uomLabel: "per 100 pcs", divisor: 100 }, // ₹13.69/box
  "SKU-10": { rawUsd: 12.1, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-11": { rawUsd: 19.8, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-12": { rawUsd: 21.0, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-13": { rawUsd: 7.8, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-14": { rawUsd: 26.5, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-15": { rawUsd: 14.0, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-16": { rawUsd: 17.6, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-17": { rawUsd: 21.5, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-18": { rawUsd: 6.9, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-19": { rawUsd: 17.2, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-20": { rawUsd: 9.8, uomLabel: "per roll", divisor: 1 }, // ₹828.10/roll
  "SKU-21": { rawUsd: 94.0, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-22": { rawUsd: 19.2, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-23": { rawUsd: 15.8, uomLabel: "per 100 pcs", divisor: 100 },
  "SKU-24": { rawUsd: 18.8, uomLabel: "per 100 pcs", divisor: 100 }, // ₹15.89/pc!
  "SKU-25": { rawUsd: 8.4, uomLabel: "per case (24 rolls)", divisor: 24 }, // ₹29.58/roll
  "SKU-26": { rawUsd: 29.5, uomLabel: "per case (12 rolls)", divisor: 12 }, // ₹207.73/roll
  "SKU-27": { rawUsd: 11.4, uomLabel: "per roll", divisor: 1 }, // ₹963.30/roll
  "SKU-28": { rawUsd: 1.85, uomLabel: "per pack", divisor: 1 }, // ₹156.33/pack
  "SKU-29": { rawUsd: 18.6, uomLabel: "per bundle (4 rolls)", divisor: 4 }, // ₹392.93/roll
  "SKU-30": { rawUsd: 10.9, uomLabel: "per 100 pcs", divisor: 100 }, // ₹9.21/pc
};

export function getShreeGaneshDerivedRateInr(skuId: string): {
  exWorksInr: number;
  formula: string;
  method: "5ply_kg" | "3ply_kg" | "last_year";
} {
  const item = RFX_LINE_ITEMS.find((i) => i.id === skuId)!;
  if (item.lineNumber <= 8 && item.weightKg) {
    const val = +(42 * item.weightKg).toFixed(2);
    return {
      exWorksInr: val,
      formula: `₹42/kg × ${item.weightKg} kg/box = ₹${val.toFixed(2)}/box`,
      method: "5ply_kg",
    };
  }
  if (item.lineNumber <= 16 && item.weightKg) {
    const val = +(38 * item.weightKg).toFixed(2);
    return {
      exWorksInr: val,
      formula: `₹38/kg × ${item.weightKg} kg/box = ₹${val.toFixed(2)}/box`,
      method: "3ply_kg",
    };
  }
  return {
    exWorksInr: item.lastYearRateInr,
    formula: `Same as FY25-26 baseline = ₹${item.lastYearRateInr.toFixed(2)}`,
    method: "last_year",
  };
}

export const VENDOR_QUESTIONNAIRE_SCORES: Record<
  string,
  {
    score: number;
    mandatoryKnockoutFailed: boolean;
    qualityCleared: boolean;
    responses: VendorQuestionnaireResponse[];
  }
> = {
  V1: {
    score: 92,
    mandatoryKnockoutFailed: false,
    qualityCleared: true,
    responses: [
      { questionId: "Q1", answer: "Yes — ISO 9001:2015 (valid 2028) & FSC Recycled attached", passed: true, score: 20, evidenceNote: "Cert #IN-9001-44821 verified in Excel Cover tab" },
      { questionId: "Q2", answer: "Yes — In-house NABL-calibrated BST & ECT lab, COA per lot", passed: true, score: 20, evidenceNote: "Sample COA attached in workbook" },
      { questionId: "Q3", answer: "4 working days across all 3 plants", passed: true, score: 15, evidenceNote: "Plants in Chakan, Hosur & Bawal" },
      { questionId: "Q4", answer: "15-day rolling FG buffer guaranteed", passed: true, score: 10, evidenceNote: "Dedicated warehouse bay" },
      { questionId: "Q5", answer: "36-hour replacement / credit note SLA", passed: true, score: 10, evidenceNote: "Contractual SLA accepted" },
      { questionId: "Q6", answer: "Net 45 Days from GRN", passed: true, score: 7, evidenceNote: "Net 45 accepted (Net 60 would earn full 10)" },
      { questionId: "Q7", answer: "Cobbs ≤ 26 g/m² test reports provided", passed: true, score: 5, evidenceNote: "Passed monsoon sizing check" },
      { questionId: "Q8", answer: "Full GST e-invoice & API ASN ready", passed: true, score: 5, evidenceNote: "SAP EDI live" },
    ],
  },
  V2: {
    score: 84,
    mandatoryKnockoutFailed: false,
    qualityCleared: true,
    responses: [
      { questionId: "Q1", answer: "Yes — ISO 9001:2015 & FSC Mix Credit", passed: true, score: 20, evidenceNote: "Referenced in PDF Page 2 Annexure" },
      { questionId: "Q2", answer: "Yes — Batch BST & ECT certificates provided", passed: true, score: 20, evidenceNote: "19.2 kg/cm² avg BST on 5-ply" },
      { questionId: "Q3", answer: "3 days BLR, 5 days MH/HR", passed: true, score: 13, evidenceNote: "Meets 5-day SLA" },
      { questionId: "Q4", answer: "12-day rolling safety stock", passed: true, score: 8, evidenceNote: "Slightly below 15-day target" },
      { questionId: "Q5", answer: "48-hour credit/replacement", passed: true, score: 10, evidenceNote: "Accepted in commercial terms" },
      { questionId: "Q6", answer: "Net 45 Days", passed: true, score: 7, evidenceNote: "Net 45 accepted" },
      { questionId: "Q7", answer: "Cobbs ≤ 28 g/m²", passed: true, score: 4, evidenceNote: "Compliant" },
      { questionId: "Q8", answer: "GST E-Invoice portal upload (manual ASN)", passed: true, score: 2, evidenceNote: "Portal upload, no API" },
    ],
  },
  V3: {
    score: 78,
    mandatoryKnockoutFailed: false,
    qualityCleared: true,
    responses: [
      { questionId: "Q1", answer: "Yes — ISO 9001 & FSC Recycled valid", passed: true, score: 20, evidenceNote: "Attached in Word Appendix A" },
      { questionId: "Q2", answer: "Yes — Automated BST lab report per dispatch", passed: true, score: 20, evidenceNote: "Verified for corrugated items" },
      { questionId: "Q3", answer: "5 days BLR/MH, 6 days Manesar", passed: true, score: 10, evidenceNote: "1 day delay risk for North hub" },
      { questionId: "Q4", answer: "10-day buffer stock", passed: true, score: 6, evidenceNote: "Partial buffer" },
      { questionId: "Q5", answer: "48-hour replacement SLA", passed: true, score: 10, evidenceNote: "Confirmed in proposal para 4" },
      { questionId: "Q6", answer: "Net 45 Days", passed: true, score: 7, evidenceNote: "Confirmed" },
      { questionId: "Q7", answer: "Cobbs ≤ 30 g/m²", passed: true, score: 3, evidenceNote: "Meets threshold" },
      { questionId: "Q8", answer: "Manual PDF ASN via email", passed: false, score: 2, evidenceNote: "No portal/API ASN" },
    ],
  },
  V4: {
    score: 61,
    mandatoryKnockoutFailed: true,
    qualityCleared: false,
    responses: [
      { questionId: "Q1", answer: "ISO 9001 valid; FSC certification pending renewal", passed: false, score: 10, evidenceNote: "Mandatory Q1 partial — FSC expired Oct 2026" },
      { questionId: "Q2", answer: "No batch BST COA (relies on mill spec sheet only)", passed: false, score: 0, evidenceNote: "MANDATORY KNOCKOUT FAILED: No per-lot BST testing" },
      { questionId: "Q3", answer: "14–18 working days (import/port consolidation)", passed: false, score: 4, evidenceNote: "Misses 5-day SLA significantly" },
      { questionId: "Q4", answer: "No safety stock in India hubs", passed: false, score: 0, evidenceNote: "Make-to-order / import" },
      { questionId: "Q5", answer: "7-day claim review cycle", passed: false, score: 4, evidenceNote: "Exceeds 48h SLA" },
      { questionId: "Q6", answer: "LC / 50% Advance + 50% BL", passed: false, score: 2, evidenceNote: "Does not meet Net 45" },
      { questionId: "Q7", answer: "Compliant per overseas mill report", passed: true, score: 6, evidenceNote: "Unverified locally" },
      { questionId: "Q8", answer: "Manual commercial invoice", passed: false, score: 1, evidenceNote: "Non-EDI" },
    ],
  },
  V5: {
    score: 68,
    mandatoryKnockoutFailed: true,
    qualityCleared: false,
    responses: [
      { questionId: "Q1", answer: "ISO 9001 active; not FSC certified", passed: false, score: 12, evidenceNote: "No FSC certificate" },
      { questionId: "Q2", answer: "BST machine under calibration — no COA for 60 days", passed: false, score: 0, evidenceNote: "MANDATORY KNOCKOUT FAILED: Cannot provide batch BST COA" },
      { questionId: "Q3", answer: "5 working days from Vapi plant", passed: true, score: 13, evidenceNote: "Fast for West, slower for South/North" },
      { questionId: "Q4", answer: "10-day buffer", passed: true, score: 6, evidenceNote: "Informal commitment" },
      { questionId: "Q5", answer: "72-hour replacement", passed: false, score: 6, evidenceNote: "Misses 48h SLA" },
      { questionId: "Q6", answer: "Net 15 Advance", passed: false, score: 2, evidenceNote: "Severe working capital penalty vs Net 45" },
      { questionId: "Q7", answer: "Standard kraft sizing", passed: true, score: 6, evidenceNote: "No lab report attached" },
      { questionId: "Q8", answer: "GST e-invoice only", passed: true, score: 3, evidenceNote: "Email invoices" },
    ],
  },
};
