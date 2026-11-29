export type DatasetId = "ithw" | "packaging";

export type SubCategory = string;

export interface RfxLineItem {
  id: string; // e.g., "SKU-01"
  lineNumber: number;
  name: string;
  spec: string;
  subCategory: SubCategory;
  standardUom: string;
  weightKg: number | null;
  pcsPerPack: number | null;
  annualQty: number;
  lastYearRateInr: number;
  targetRateInr: number;
}

export interface QuestionnaireItem {
  id: string;
  question: string;
  weight: number;
  mandatoryKnockout: boolean;
  requirement: string;
}

export interface RfxDocument {
  id: string;
  datasetId?: DatasetId;
  title: string;
  buyerCompany: string;
  category: string;
  currency: "INR";
  fxAssumptions: {
    USD_TO_INR: number;
    effectiveDate: string;
  };
  deliveryLocations: string[];
  paymentTermsTarget: string;
  qualityPassThreshold: number;
  scopeSummary: string;
  commercialTerms: string[];
  lineItems: RfxLineItem[];
  questionnaire: QuestionnaireItem[];
  dispatchedAt: string | null;
}

export type QuoteFormat = "xlsx" | "pdf" | "docx" | "jpg" | "email";

export type CellTrustStatus =
  | "verified"
  | "converted"
  | "assumed"
  | "needs_review"
  | "missing";

export interface NormalizedQuoteCell {
  skuId: string;
  rawQuotedText: string | null;
  rawUnitPrice: number | null;
  rawCurrency: "INR" | "USD" | null;
  rawUom: string | null;
  normalizedUnitPriceInr: number | null; // Ex-works Ex-GST base normalized to standardUom
  effectiveLandedUnitPriceInr: number | null; // After freight/rebate/imaging-or-tooling adjustments
  nonRebateLandedUnitPriceInr?: number | null; // Landed price if vendor's conditional volume discount threshold is breached
  conversionFormula: string;
  confidence: number;
  status: CellTrustStatus;
  sourceExcerpt: string;
  sourceLocation: string;
  ambiguityNote: string | null;
  specMismatchNote?: string | null; // e.g. "Quoted 1-Yr Carry-In instead of 3-Yr NBD"
  outlierVariancePct?: number | null; // % diff vs FY25 baseline when flagged > ±40%
  gstStripped?: boolean;
  humanApproved?: boolean;
  overriddenPriceInr?: number | null;
}

export interface VendorQuestionnaireResponse {
  questionId: string;
  answer: string;
  passed: boolean;
  score: number;
  evidenceNote: string;
}

export interface VendorRevisionEntry {
  version: number;
  skuId: string;
  oldPriceInr: number | null;
  newPriceInr: number;
  note: string;
  timestamp: string;
}

export interface VendorSubmission {
  vendorId: string;
  datasetId?: DatasetId;
  vendorName: string;
  shortName: string;
  city: string;
  contactPerson: string;
  contactEmail: string;
  channel: string;
  receivedAt: string;
  format: QuoteFormat;
  fileName: string;
  filePath: string;
  rawSummaryNote: string;
  revisionVersion?: number;
  revisionHistory?: VendorRevisionEntry[];
  commercialTermsExtracted: {
    currencyQuoted: string;
    paymentTerms: string;
    paymentDaysFromGrn?: number; // Net 45 = 45, Net 15 Adv = -15, 50% Adv/LC = -30
    freightClause: string;
    freightAdjustmentPct: number;
    rebateClause: string;
    rebatePctOnEligibleLines: number;
    rebateMinThresholdInr?: number; // e.g., 20_000_000 (₹2.0 Cr)
    toolingFeePerPcNote: string;
    leadTimeDays: number;
    gstNote: string;
    gstIncludedInQuote?: boolean;
    importCustomsDutyPct?: number; // e.g., 7.5% BCD on CIF imports
  };
  questionnaireScore: number;
  mandatoryKnockoutFailed: boolean;
  qualityCleared: boolean;
  questionnaireResponses: VendorQuestionnaireResponse[];
  cells: Record<string, NormalizedQuoteCell>;
  extractionMeta: {
    mode: "live_gemini" | "cached_baseline" | "not_extracted";
    modelUsed: string | null;
    extractedAt: string | null;
    durationMs: number | null;
    warnings: string[];
  };
}

export interface ChartSeriesSpec {
  type: "bar" | "stacked_bar";
  title: string;
  subtitle?: string;
  xKey: string;
  yUnit: "INR_LAKHS" | "INR" | "PERCENT" | "COUNT";
  series: { key: string; label: string; color: string }[];
  data: Record<string, string | number>[];
}

export interface AwardLineAllocation {
  skuId: string;
  itemName: string;
  annualQty: number;
  selectedVendorId: string;
  selectedVendorName: string;
  effectiveUnitPriceInr: number;
  annualSpendInr: number;
  baselineSpendInr: number;
  savingsInr: number;
  rationale: string;
}

export interface ScenarioResult {
  scenarioName: string;
  description: string;
  qualityGated: boolean;
  coveredSkus: number;
  totalSkus: number;
  totalLandedSpendInr: number;
  baselineSpendInr: number;
  savingsInr: number;
  savingsPct: number;
  rebateClawbackWarnings: string[];
  workingCapitalIncluded: boolean;
  customsDutyIncluded: boolean;
  vendorBreakdown: {
    vendorId: string;
    vendorName: string;
    skusWon: number;
    annualSpendInr: number;
    sharePct: number;
    qualityCleared: boolean;
  }[];
  missingSkuHandling: string;
  allocations: AwardLineAllocation[];
}
