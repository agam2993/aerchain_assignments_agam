import { ITHW_LINE_ITEMS } from "./ithw-data";
import { VendorQuestionnaireResponse } from "./types";

// Vendor 1: Meridian TechSystems (.xlsx, 30/30, +2.5% insured logistics hidden in Tab 3)
export const ITHW_V1_MERIDIAN_RATES_INR: Record<string, number> = {
  "SKU-01": 83200,
  "SKU-02": 111000,
  "SKU-03": 183500,
  "SKU-04": 64200,
  "SKU-05": 134000,
  "SKU-06": 49100,
  "SKU-07": 203000,
  "SKU-08": 54800,
  "SKU-09": 22900,
  "SKU-10": 12950,
  "SKU-11": 41400,
  "SKU-12": 12500,
  "SKU-13": 3180,
  "SKU-14": 6380,
  "SKU-15": 5520,
  "SKU-16": 2040,
  "SKU-17": 31800,
  "SKU-18": 157500,
  "SKU-19": 73200,
  "SKU-20": 107500,
  "SKU-21": 86200,
  "SKU-22": 20200, // Strong on networking & security
  "SKU-23": 5950,
  "SKU-24": 7320,
  "SKU-25": 4320,
  "SKU-26": 6480,
  "SKU-27": 49800,
  "SKU-28": 2240,
  "SKU-29": 6720,
  "SKU-30": 48400,
};

// Vendor 2: Sahyadri Enterprise (.pdf, 30/30, 4.0% volume rebate on SKU-01..14, +1850/unit BIOS imaging on SKU-01..08, +1.5% freight)
export const ITHW_V2_SAHYADRI_RATES_INR: Record<string, number> = {
  "SKU-01": 82400, // After -4% +1.5% +1850 = 82144
  "SKU-02": 110200,
  "SKU-03": 184000,
  "SKU-04": 63600,
  "SKU-05": 133500,
  "SKU-06": 48900,
  "SKU-07": 202000,
  "SKU-08": 54600,
  "SKU-09": 22500, // No imaging fee on monitors/docks -> after -4% +1.5% = 21924!
  "SKU-10": 12750,
  "SKU-11": 40800,
  "SKU-12": 12300,
  "SKU-13": 3100,
  "SKU-14": 6250,
  "SKU-15": 5590,
  "SKU-16": 2090,
  "SKU-17": 32400,
  "SKU-18": 159500,
  "SKU-19": 74500,
  "SKU-20": 109500,
  "SKU-21": 87800,
  "SKU-22": 20900,
  "SKU-23": 6120,
  "SKU-24": 7450,
  "SKU-25": 4420,
  "SKU-26": 6620,
  "SKU-27": 51200,
  "SKU-28": 2290,
  "SKU-29": 6880,
  "SKU-30": 49600,
};

// Vendor 3: Deccan Infotech (.docx prose, FOR destination 0% freight, ONLY 27/30 lines: omits SKU-22, SKU-27, SKU-30)
export const ITHW_V3_DECCAN_RATES_INR: Record<string, number | null> = {
  "SKU-01": 84500,
  "SKU-02": 112800,
  "SKU-03": 186000,
  "SKU-04": 65100,
  "SKU-05": 136000,
  "SKU-06": 48400, // Competitive on desktops
  "SKU-07": 204500,
  "SKU-08": 53900, // Competitive on rugged tablets
  "SKU-09": 23100,
  "SKU-10": 12900,
  "SKU-11": 41900,
  "SKU-12": 12650,
  "SKU-13": 3150,
  "SKU-14": 6420,
  "SKU-15": 5320, // Competitive on webcams/adapters/networking/upgrades
  "SKU-16": 1960,
  "SKU-17": 30800,
  "SKU-18": 153500,
  "SKU-19": 71500,
  "SKU-20": 104500,
  "SKU-21": 84200,
  "SKU-22": null, // Missing!
  "SKU-23": 5750,
  "SKU-24": 7100,
  "SKU-25": 4150,
  "SKU-26": 6250,
  "SKU-27": null, // Missing!
  "SKU-28": 2140,
  "SKU-29": 6580,
  "SKU-30": null, // Missing!
};

// Vendor 4: Apex Global Hardware Direct (Angled JPG photo, USD @ 84.50, mismatched pack/carton/tray/lot UOMs, Quality FAIL 58/100)
export const ITHW_V4_APEXGLOBAL_RAW: Record<
  string,
  { rawUsd: number; uomLabel: string; divisor: number }
> = {
  "SKU-01": { rawUsd: 915.0, uomLabel: "per unit", divisor: 1 }, // ₹77,317.50
  "SKU-02": { rawUsd: 1225.0, uomLabel: "per unit", divisor: 1 },
  "SKU-03": { rawUsd: 2040.0, uomLabel: "per unit", divisor: 1 },
  "SKU-04": { rawUsd: 710.0, uomLabel: "per unit", divisor: 1 },
  "SKU-05": { rawUsd: 1490.0, uomLabel: "per unit", divisor: 1 },
  "SKU-06": { rawUsd: 535.0, uomLabel: "per unit", divisor: 1 },
  "SKU-07": { rawUsd: 2260.0, uomLabel: "per unit", divisor: 1 },
  "SKU-08": { rawUsd: 605.0, uomLabel: "per unit", divisor: 1 },
  "SKU-09": { rawUsd: 248.0, uomLabel: "per unit", divisor: 1 },
  "SKU-10": { rawUsd: 138.0, uomLabel: "per unit", divisor: 1 },
  "SKU-11": { rawUsd: 455.0, uomLabel: "per unit", divisor: 1 },
  "SKU-12": { rawUsd: 1360.0, uomLabel: "per carton (10 units)", divisor: 10 }, // ₹11,492/unit
  "SKU-13": { rawUsd: 335.0, uomLabel: "per carton (10 units)", divisor: 10 }, // ₹2,830.75/unit
  "SKU-14": { rawUsd: 685.0, uomLabel: "per carton (10 units)", divisor: 10 },
  "SKU-15": { rawUsd: 590.0, uomLabel: "per carton (10 units)", divisor: 10 },
  "SKU-16": { rawUsd: 430.0, uomLabel: "per tray (20 units)", divisor: 20 }, // ₹1,816.75/unit
  "SKU-17": { rawUsd: 345.0, uomLabel: "per unit", divisor: 1 },
  "SKU-18": { rawUsd: 1710.0, uomLabel: "per unit", divisor: 1 },
  "SKU-19": { rawUsd: 795.0, uomLabel: "per unit", divisor: 1 },
  "SKU-20": { rawUsd: 1165.0, uomLabel: "per unit", divisor: 1 },
  "SKU-21": { rawUsd: 945.0, uomLabel: "per unit", divisor: 1 },
  "SKU-22": { rawUsd: 220.0, uomLabel: "per pack (4 pcs)", divisor: 1 }, // matches per pack
  "SKU-23": { rawUsd: 64.0, uomLabel: "per box (20 cords)", divisor: 1 }, // matches per box
  "SKU-24": { rawUsd: 1560.0, uomLabel: "per tray (20 units)", divisor: 20 }, // ₹6,591/unit
  "SKU-25": { rawUsd: 920.0, uomLabel: "per tray (20 units)", divisor: 20 }, // ₹3,887/unit
  "SKU-26": { rawUsd: 71.0, uomLabel: "per unit", divisor: 1 },
  "SKU-27": { rawUsd: 550.0, uomLabel: "per unit", divisor: 1 },
  "SKU-28": { rawUsd: 1180.0, uomLabel: "per lot (50 units)", divisor: 50 }, // ₹1,994.20/unit
  "SKU-29": { rawUsd: 74.0, uomLabel: "per unit", divisor: 1 },
  "SKU-30": { rawUsd: 525.0, uomLabel: "per pack (10 keys)", divisor: 1 },
};

// Vendor 5: Bharat MicroTech (Terse email: -4% off last year lines 1-6, -₹1200/unit off last year lines 7-14, rest same as last year, +3.5% freight, Net 15 advance, Quality FAIL 64/100)
export function getBharatMicroTechDerivedRateInr(skuId: string): {
  exWorksInr: number;
  formula: string;
  method: "pct_off_last_year" | "flat_off_last_year" | "last_year";
} {
  const item = ITHW_LINE_ITEMS.find((i) => i.id === skuId)!;
  if (item.lineNumber <= 6) {
    const val = +(item.lastYearRateInr * 0.96).toFixed(2);
    return {
      exWorksInr: val,
      formula: `₹${item.lastYearRateInr.toLocaleString("en-IN")} × 0.96 (-4% vs FY25) = ₹${val.toFixed(2)}`,
      method: "pct_off_last_year",
    };
  }
  if (item.lineNumber <= 14) {
    const val = +(item.lastYearRateInr - 1200).toFixed(2);
    return {
      exWorksInr: val,
      formula: `₹${item.lastYearRateInr.toLocaleString("en-IN")} - ₹1,200 = ₹${val.toFixed(2)}`,
      method: "flat_off_last_year",
    };
  }
  return {
    exWorksInr: item.lastYearRateInr,
    formula: `Same as FY25-26 baseline = ₹${item.lastYearRateInr.toFixed(2)}`,
    method: "last_year",
  };
}

export const ITHW_QUESTIONNAIRE_SCORES: Record<
  string,
  {
    score: number;
    mandatoryKnockoutFailed: boolean;
    qualityCleared: boolean;
    responses: VendorQuestionnaireResponse[];
  }
> = {
  V1: {
    score: 93,
    mandatoryKnockoutFailed: false,
    qualityCleared: true,
    responses: [
      { questionId: "Q1", answer: "Yes — OEM Platinum MAF letters attached for Dell/Lenovo/Cisco", passed: true, score: 20, evidenceNote: "MAF Ref #OEM-IN-88412 verified in Excel Cover tab" },
      { questionId: "Q2", answer: "Yes — Valid BIS CRS & CPCB E-Waste EPR certificates", passed: true, score: 20, evidenceNote: "EPR Reg #B-29016/2026 attached" },
      { questionId: "Q3", answer: "4 working days PAN-India + 24h DOA swap", passed: true, score: 15, evidenceNote: "Hubs in Bengaluru, Mumbai & Gurugram" },
      { questionId: "Q4", answer: "Automated Windows Autopilot hash API & laser asset tags", passed: true, score: 10, evidenceNote: "Included in standard staging" },
      { questionId: "Q5", answer: "3-Yr NBD Onsite PAN-India covering 18,000+ PINs", passed: true, score: 10, evidenceNote: "Direct OEM NBD entitlement" },
      { questionId: "Q6", answer: "Net 45 Days from GRN", passed: true, score: 8, evidenceNote: "Net 45 accepted" },
      { questionId: "Q7", answer: "ISO 27001:2022 certified staging center", passed: true, score: 5, evidenceNote: "Audit cert valid 2028" },
      { questionId: "Q8", answer: "Serialized ASN XML/API + GST E-Invoice", passed: true, score: 5, evidenceNote: "ERP ASN live" },
    ],
  },
  V2: {
    score: 86,
    mandatoryKnockoutFailed: false,
    qualityCleared: true,
    responses: [
      { questionId: "Q1", answer: "Yes — OEM Gold MAF letters & back-to-back warranty", passed: true, score: 20, evidenceNote: "Referenced in PDF Annexure A" },
      { questionId: "Q2", answer: "Yes — BIS CRS & CPCB EPR compliant", passed: true, score: 20, evidenceNote: "Verified on letterhead" },
      { questionId: "Q3", answer: "3 days Mumbai, 5 days BLR/GGN, 48h DOA swap", passed: true, score: 14, evidenceNote: "Meets 5-day SLA" },
      { questionId: "Q4", answer: "Autopilot hash + BIOS imaging (₹1,850/unit extra)", passed: true, score: 8, evidenceNote: "Available with Footnote #2 surcharge" },
      { questionId: "Q5", answer: "3-Yr NBD Onsite via OEM network", passed: true, score: 10, evidenceNote: "Confirmed" },
      { questionId: "Q6", answer: "Net 45 Days", passed: true, score: 7, evidenceNote: "Confirmed" },
      { questionId: "Q7", answer: "ISO 27001 staging cage in Navi Mumbai", passed: true, score: 5, evidenceNote: "Compliant" },
      { questionId: "Q8", answer: "CSV serialized ASN via email + GST E-Invoice", passed: true, score: 2, evidenceNote: "Manual CSV upload" },
    ],
  },
  V3: {
    score: 79,
    mandatoryKnockoutFailed: false,
    qualityCleared: true,
    responses: [
      { questionId: "Q1", answer: "Yes — OEM Authorized Reseller MAF valid for quoted lines", passed: true, score: 20, evidenceNote: "Attached in Word Appendix A" },
      { questionId: "Q2", answer: "Yes — BIS CRS & EPR compliance active", passed: true, score: 20, evidenceNote: "Verified" },
      { questionId: "Q3", answer: "5 days BLR/BOM, 7 days Gurugram", passed: true, score: 10, evidenceNote: "2-day North SLA slip risk" },
      { questionId: "Q4", answer: "Autopilot CSV export available", passed: true, score: 7, evidenceNote: "No laser tagging" },
      { questionId: "Q5", answer: "3-Yr NBD Onsite OEM warranty", passed: true, score: 10, evidenceNote: "Confirmed" },
      { questionId: "Q6", answer: "Net 45 Days", passed: true, score: 7, evidenceNote: "Confirmed" },
      { questionId: "Q7", answer: "Standard locked warehouse (no ISO 27001)", passed: false, score: 3, evidenceNote: "Basic security only" },
      { questionId: "Q8", answer: "PDF packing list + GST E-Invoice", passed: false, score: 2, evidenceNote: "No serialized ASN API" },
    ],
  },
  V4: {
    score: 58,
    mandatoryKnockoutFailed: true,
    qualityCleared: false,
    responses: [
      { questionId: "Q1", answer: "No India OEM MAF (Parallel/Bonded Singapore import)", passed: false, score: 0, evidenceNote: "MANDATORY KNOCKOUT FAILED: Non-India OEM warranty risk" },
      { questionId: "Q2", answer: "CE/FCC only — no BIS CRS or CPCB E-Waste EPR", passed: false, score: 0, evidenceNote: "MANDATORY KNOCKOUT FAILED: Missing BIS CRS & EPR" },
      { questionId: "Q3", answer: "16–20 working days (import customs clearance)", passed: false, score: 4, evidenceNote: "Misses 5-day SLA significantly" },
      { questionId: "Q4", answer: "Not available (shipped factory sealed)", passed: false, score: 0, evidenceNote: "No Autopilot staging" },
      { questionId: "Q5", answer: "Carry-in Singapore / 3rd party depot only", passed: false, score: 4, evidenceNote: "No NBD Onsite" },
      { questionId: "Q6", answer: "LC / 50% Advance + 50% BL", passed: false, score: 2, evidenceNote: "Does not meet Net 45" },
      { questionId: "Q7", answer: "Not applicable", passed: false, score: 0, evidenceNote: "Unverified" },
      { questionId: "Q8", answer: "Commercial import invoice", passed: false, score: 1, evidenceNote: "Non-GST e-invoice" },
    ],
  },
  V5: {
    score: 64,
    mandatoryKnockoutFailed: true,
    qualityCleared: false,
    responses: [
      { questionId: "Q1", answer: "OEM Gold MAF under renewal — not attached", passed: false, score: 8, evidenceNote: "MANDATORY KNOCKOUT FAILED: Expired/unverified MAF" },
      { questionId: "Q2", answer: "BIS CRS via OEM; E-Waste EPR pending renewal", passed: false, score: 10, evidenceNote: "Incomplete EPR proof" },
      { questionId: "Q3", answer: "5 days NCR, 7-day DOA swap turnaround", passed: true, score: 11, evidenceNote: "DOA exceeds 48h target" },
      { questionId: "Q4", answer: "Manual serial spreadsheet post-dispatch", passed: false, score: 4, evidenceNote: "No pre-dispatch Autopilot hash" },
      { questionId: "Q5", answer: "OEM NBD Onsite once MAF renewed", passed: true, score: 8, evidenceNote: "Conditional on MAF" },
      { questionId: "Q6", answer: "Net 15 Advance", passed: false, score: 2, evidenceNote: "Severe working capital penalty vs Net 45" },
      { questionId: "Q7", answer: "No ISO 27001 certification", passed: false, score: 3, evidenceNote: "Not certified" },
      { questionId: "Q8", answer: "GST e-invoice via email", passed: true, score: 3, evidenceNote: "Manual ASN" },
    ],
  },
};
