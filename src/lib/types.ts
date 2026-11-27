export type DatasetId = "ithw" | "packaging";

export type SubCategory = string;

export interface RfxLineItem {
  id: string; // e.g., "SKU-01"
  lineNumber: number;
  name: string;
  spec: string;
  subCategory: SubCategory;
  standardUom: string; // e.g. "per unit", "per pack", "per box", "per roll"
  weightKg: number | null;
  pcsPerPack: number | null;
  annualQty: number;
  lastYearRateInr: number;
  targetRateInr: number;
}

export interface QuestionnaireItem {
  id: string;
  question: string;
  weight: number; // out of 100 total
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
  qualityPassThreshold: number; // e.g., 75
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
  normalizedUnitPriceInr: number | null; // Ex-works / base normalized to standardUom
  effectiveLandedUnitPriceInr: number | null; // After freight/rebate/imaging-or-tooling adjustments
  conversionFormula: string;
  confidence: number; // 0.0 to 1.0
  status: CellTrustStatus;
  sourceExcerpt: string;
  sourceLocation: string;
  ambiguityNote: string | null;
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
  commercialTermsExtracted: {
    currencyQuoted: string;
    paymentTerms: string;
    freightClause: string;
    freightAdjustmentPct: number;
    rebateClause: string;
    rebatePctOnEligibleLines: number;
    toolingFeePerPcNote: string;
    leadTimeDays: number;
    gstNote: string;
  };
  questionnaireScore: number;
  mandatoryKnockoutFailed: boolean;
  qualityCleared: boolean;
  questionnaireResponses: VendorQuestionnaireResponse[];
  cells: Record<string, NormalizedQuoteCell>; // keyed by skuId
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
