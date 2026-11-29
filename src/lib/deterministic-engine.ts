import {
  AwardLineAllocation,
  NormalizedQuoteCell,
  RfxDocument,
  ScenarioResult,
  SubCategory,
  VendorSubmission,
} from "./types";

export interface CostNormalizationFlags {
  includeWorkingCapital?: boolean; // 10% p.a. WACC vs Net 45 Days target
  includeCustomsDuty?: boolean; // Apply importCustomsDutyPct (e.g. +7.5% BCD on CIF USD imports)
  usdToInrOverride?: number;
}

export function getWorkingCapitalMultiplier(vendor: VendorSubmission, enabled?: boolean): number {
  if (!enabled) return 1;
  const days = vendor.commercialTermsExtracted.paymentDaysFromGrn ?? 45;
  const deltaDays = 45 - days; // positive = buyer pays earlier than Net 45
  if (deltaDays <= 0) return 1;
  return 1 + (deltaDays / 365) * 0.1; // 10% p.a. cost of capital
}

export function getCustomsDutyMultiplier(vendor: VendorSubmission, enabled?: boolean): number {
  if (!enabled) return 1;
  const bcd = vendor.commercialTermsExtracted.importCustomsDutyPct ?? 0;
  return bcd > 0 ? 1 + bcd / 100 : 1;
}

export function getEffectiveUnitPrice(
  cell: NormalizedQuoteCell | undefined,
  vendor?: VendorSubmission,
  rfx?: RfxDocument,
  flags?: CostNormalizationFlags
): number | null {
  if (!cell || cell.status === "missing") return null;
  if (cell.overriddenPriceInr != null && Number.isFinite(cell.overriddenPriceInr)) {
    return cell.overriddenPriceInr;
  }
  let price = cell.effectiveLandedUnitPriceInr;
  if (price == null) return null;

  if (
    flags?.usdToInrOverride &&
    cell.rawCurrency === "USD" &&
    rfx &&
    rfx.fxAssumptions.USD_TO_INR > 0
  ) {
    price = price * (flags.usdToInrOverride / rfx.fxAssumptions.USD_TO_INR);
  }
  if (vendor) {
    price =
      price *
      getWorkingCapitalMultiplier(vendor, flags?.includeWorkingCapital) *
      getCustomsDutyMultiplier(vendor, flags?.includeCustomsDuty);
  }
  return +price.toFixed(2);
}

export function getBaseUnitPrice(cell: NormalizedQuoteCell | undefined): number | null {
  if (!cell || cell.status === "missing") return null;
  if (cell.overriddenPriceInr != null && Number.isFinite(cell.overriddenPriceInr)) {
    return cell.overriddenPriceInr;
  }
  return cell.normalizedUnitPriceInr;
}

export interface VendorComputedMetrics {
  vendorId: string;
  vendorName: string;
  shortName: string;
  format: string;
  qualityScore: number;
  qualityCleared: boolean;
  mandatoryKnockoutFailed: boolean;
  coveredSkus: number;
  totalSkus: number;
  missingSkuIds: string[];
  exWorksQuotedSpendInr: number;
  effectiveQuotedSpendInr: number;
  imputedFullBasketSpendInr: number;
  baselineOnCoveredSkusInr: number;
  savingsVsBaselineOnCoveredPct: number;
  fullBaselineSpendInr: number;
  savingsVsFullBaselinePct: number;
  trustCounts: {
    verified: number;
    converted: number;
    assumed: number;
    needs_review: number;
    missing: number;
  };
  specDriftCount: number;
  averageConfidence: number;
  freightClause: string;
  rebateClause: string;
  paymentTerms: string;
  leadTimeDays: number;
}

export function computeVendorMetrics(
  vendor: VendorSubmission,
  rfx: RfxDocument,
  flags?: CostNormalizationFlags
): VendorComputedMetrics {
  const trustCounts = {
    verified: 0,
    converted: 0,
    assumed: 0,
    needs_review: 0,
    missing: 0,
  };

  let exWorksQuotedSpendInr = 0;
  let effectiveQuotedSpendInr = 0;
  let imputedFullBasketSpendInr = 0;
  let baselineOnCoveredSkusInr = 0;
  let fullBaselineSpendInr = 0;
  let coveredSkus = 0;
  let specDriftCount = 0;
  let confidenceSum = 0;
  const missingSkuIds: string[] = [];

  for (const item of rfx.lineItems) {
    const baselineLine = item.annualQty * item.lastYearRateInr;
    fullBaselineSpendInr += baselineLine;

    const cell = vendor.cells[item.id];
    const eff = getEffectiveUnitPrice(cell, vendor, rfx, flags);
    const base = getBaseUnitPrice(cell);

    if (!cell || eff == null || cell.status === "missing") {
      trustCounts.missing += 1;
      missingSkuIds.push(item.id);
      imputedFullBasketSpendInr += baselineLine;
      continue;
    }

    coveredSkus += 1;
    trustCounts[cell.status] += 1;
    if (cell.specMismatchNote) specDriftCount += 1;
    confidenceSum += cell.confidence;

    const effLine = item.annualQty * eff;
    const baseLine = item.annualQty * (base ?? eff);

    exWorksQuotedSpendInr += baseLine;
    effectiveQuotedSpendInr += effLine;
    imputedFullBasketSpendInr += effLine;
    baselineOnCoveredSkusInr += baselineLine;
  }

  const savingsVsBaselineOnCoveredPct =
    baselineOnCoveredSkusInr > 0
      ? ((baselineOnCoveredSkusInr - effectiveQuotedSpendInr) / baselineOnCoveredSkusInr) * 100
      : 0;

  const savingsVsFullBaselinePct =
    fullBaselineSpendInr > 0
      ? ((fullBaselineSpendInr - imputedFullBasketSpendInr) / fullBaselineSpendInr) * 100
      : 0;

  return {
    vendorId: vendor.vendorId,
    vendorName: vendor.vendorName,
    shortName: vendor.shortName,
    format: vendor.format,
    qualityScore: vendor.questionnaireScore,
    qualityCleared: vendor.qualityCleared,
    mandatoryKnockoutFailed: vendor.mandatoryKnockoutFailed,
    coveredSkus,
    totalSkus: rfx.lineItems.length,
    missingSkuIds,
    exWorksQuotedSpendInr: Math.round(exWorksQuotedSpendInr),
    effectiveQuotedSpendInr: Math.round(effectiveQuotedSpendInr),
    imputedFullBasketSpendInr: Math.round(imputedFullBasketSpendInr),
    baselineOnCoveredSkusInr: Math.round(baselineOnCoveredSkusInr),
    savingsVsBaselineOnCoveredPct: +savingsVsBaselineOnCoveredPct.toFixed(2),
    fullBaselineSpendInr: Math.round(fullBaselineSpendInr),
    savingsVsFullBaselinePct: +savingsVsFullBaselinePct.toFixed(2),
    trustCounts,
    specDriftCount,
    averageConfidence: coveredSkus > 0 ? +(confidenceSum / coveredSkus).toFixed(2) : 0,
    freightClause: vendor.commercialTermsExtracted.freightClause,
    rebateClause: vendor.commercialTermsExtracted.rebateClause,
    paymentTerms: vendor.commercialTermsExtracted.paymentTerms,
    leadTimeDays: vendor.commercialTermsExtracted.leadTimeDays,
  };
}

export interface ScenarioOptions extends CostNormalizationFlags {
  mode:
    | "single_vendor_best"
    | "cheapest_per_line_unconstrained"
    | "quality_gated_split"
    | "resilient_70_30_split";
  excludeVendorIds?: string[];
  subCategoryFilter?: SubCategory | "ALL";
}

function getPriceWithClawbackOption(
  vendor: VendorSubmission,
  cell: NormalizedQuoteCell | undefined,
  rfx: RfxDocument,
  flags: CostNormalizationFlags,
  forfeitRebate: boolean
): number | null {
  if (!cell || cell.status === "missing") return null;
  if (cell.overriddenPriceInr != null && Number.isFinite(cell.overriddenPriceInr)) {
    return cell.overriddenPriceInr;
  }
  let base =
    forfeitRebate && cell.nonRebateLandedUnitPriceInr != null
      ? cell.nonRebateLandedUnitPriceInr
      : cell.effectiveLandedUnitPriceInr;
  if (base == null) return null;

  if (
    flags.usdToInrOverride &&
    cell.rawCurrency === "USD" &&
    rfx.fxAssumptions.USD_TO_INR > 0
  ) {
    base = base * (flags.usdToInrOverride / rfx.fxAssumptions.USD_TO_INR);
  }
  base =
    base *
    getWorkingCapitalMultiplier(vendor, flags.includeWorkingCapital) *
    getCustomsDutyMultiplier(vendor, flags.includeCustomsDuty);

  return +base.toFixed(2);
}

function runAllocationPass(
  vendors: VendorSubmission[],
  rfx: RfxDocument,
  options: ScenarioOptions,
  clawedBackVendorIds: Set<string>
): {
  allocations: AwardLineAllocation[];
  vendorTotals: Map<
    string,
    { vendorName: string; skusWon: number; spend: number; qualityCleared: boolean }
  >;
} {
  const excluded = new Set(options.excludeVendorIds ?? []);
  const qualityGated =
    options.mode === "quality_gated_split" ||
    options.mode === "single_vendor_best" ||
    options.mode === "resilient_70_30_split";

  const eligibleVendors = vendors.filter((v) => {
    if (excluded.has(v.vendorId)) return false;
    if (qualityGated && !v.qualityCleared) return false;
    return true;
  });

  const targetItems = rfx.lineItems.filter((item) =>
    options.subCategoryFilter && options.subCategoryFilter !== "ALL"
      ? item.subCategory === options.subCategoryFilter
      : true
  );

  const allocations: AwardLineAllocation[] = [];
  const vendorTotals = new Map<
    string,
    { vendorName: string; skusWon: number; spend: number; qualityCleared: boolean }
  >();

  for (const v of vendors) {
    vendorTotals.set(v.vendorId, {
      vendorName: v.shortName,
      skusWon: 0,
      spend: 0,
      qualityCleared: v.qualityCleared,
    });
  }

  if (options.mode === "single_vendor_best") {
    const fullCoverageVendors = eligibleVendors.filter((v) =>
      targetItems.every((item) => getEffectiveUnitPrice(v.cells[item.id], v, rfx, options) != null)
    );
    const pool = fullCoverageVendors.length > 0 ? fullCoverageVendors : eligibleVendors;
    let bestVendor = pool[0];
    let bestSpend = Infinity;
    for (const v of pool) {
      const spend = targetItems.reduce((s, item) => {
        const p = getPriceWithClawbackOption(
          v,
          v.cells[item.id],
          rfx,
          options,
          clawedBackVendorIds.has(v.vendorId)
        );
        return s + item.annualQty * (p ?? item.lastYearRateInr);
      }, 0);
      if (spend < bestSpend) {
        bestSpend = spend;
        bestVendor = v;
      }
    }

    if (bestVendor) {
      for (const item of targetItems) {
        const p =
          getPriceWithClawbackOption(
            bestVendor,
            bestVendor.cells[item.id],
            rfx,
            options,
            clawedBackVendorIds.has(bestVendor.vendorId)
          ) ?? item.lastYearRateInr;
        const spend = item.annualQty * p;
        const base = item.annualQty * item.lastYearRateInr;
        allocations.push({
          skuId: item.id,
          itemName: item.name,
          annualQty: item.annualQty,
          selectedVendorId: bestVendor.vendorId,
          selectedVendorName: bestVendor.shortName,
          effectiveUnitPriceInr: +p.toFixed(2),
          annualSpendInr: Math.round(spend),
          baselineSpendInr: Math.round(base),
          savingsInr: Math.round(base - spend),
          rationale: `Single-vendor full-basket contract with ${bestVendor.shortName} (Quality ${bestVendor.questionnaireScore}/100).`,
        });
        const vt = vendorTotals.get(bestVendor.vendorId)!;
        vt.skusWon += 1;
        vt.spend += spend;
      }
    }
  } else if (options.mode === "resilient_70_30_split") {
    for (const item of targetItems) {
      const candidates = eligibleVendors
        .map((v) => ({
          vendor: v,
          price: getPriceWithClawbackOption(
            v,
            v.cells[item.id],
            rfx,
            options,
            clawedBackVendorIds.has(v.vendorId)
          ),
        }))
        .filter((c): c is { vendor: VendorSubmission; price: number } => c.price != null)
        .sort((a, b) => a.price - b.price);

      if (candidates.length === 0) continue;
      const primary = candidates[0];
      const secondary = candidates[1] ?? candidates[0];
      const blendedPrice =
        candidates.length > 1 ? primary.price * 0.7 + secondary.price * 0.3 : primary.price;
      const spend = item.annualQty * blendedPrice;
      const base = item.annualQty * item.lastYearRateInr;

      allocations.push({
        skuId: item.id,
        itemName: item.name,
        annualQty: item.annualQty,
        selectedVendorId:
          candidates.length > 1
            ? `${primary.vendor.vendorId}+${secondary.vendor.vendorId}`
            : primary.vendor.vendorId,
        selectedVendorName:
          candidates.length > 1
            ? `${primary.vendor.shortName} (70%) / ${secondary.vendor.shortName} (30%)`
            : `${primary.vendor.shortName} (100%)`,
        effectiveUnitPriceInr: +blendedPrice.toFixed(2),
        annualSpendInr: Math.round(spend),
        baselineSpendInr: Math.round(base),
        savingsInr: Math.round(base - spend),
        rationale:
          candidates.length > 1
            ? `70% @ ₹${primary.price.toLocaleString("en-IN")} (${primary.vendor.shortName}) + 30% @ ₹${secondary.price.toLocaleString("en-IN")} (${secondary.vendor.shortName})`
            : `Only 1 qualified vendor quoted`,
      });

      if (candidates.length > 1) {
        const vt1 = vendorTotals.get(primary.vendor.vendorId)!;
        vt1.skusWon += 1;
        vt1.spend += item.annualQty * 0.7 * primary.price;
        const vt2 = vendorTotals.get(secondary.vendor.vendorId)!;
        vt2.spend += item.annualQty * 0.3 * secondary.price;
      } else {
        const vt1 = vendorTotals.get(primary.vendor.vendorId)!;
        vt1.skusWon += 1;
        vt1.spend += spend;
      }
    }
  } else {
    for (const item of targetItems) {
      const candidates = eligibleVendors
        .map((v) => ({
          vendor: v,
          price: getPriceWithClawbackOption(
            v,
            v.cells[item.id],
            rfx,
            options,
            clawedBackVendorIds.has(v.vendorId)
          ),
        }))
        .filter((c): c is { vendor: VendorSubmission; price: number } => c.price != null)
        .sort((a, b) => a.price - b.price);

      if (candidates.length === 0) continue;
      const winner = candidates[0];
      const runnerUp = candidates[1];
      const spend = item.annualQty * winner.price;
      const base = item.annualQty * item.lastYearRateInr;

      allocations.push({
        skuId: item.id,
        itemName: item.name,
        annualQty: item.annualQty,
        selectedVendorId: winner.vendor.vendorId,
        selectedVendorName: winner.vendor.shortName,
        effectiveUnitPriceInr: +winner.price.toFixed(2),
        annualSpendInr: Math.round(spend),
        baselineSpendInr: Math.round(base),
        savingsInr: Math.round(base - spend),
        rationale: runnerUp
          ? `Lowest ${qualityGated ? "qualified " : ""}landed rate (₹${(runnerUp.price - winner.price).toFixed(2)} below ${runnerUp.vendor.shortName})`
          : "Sole qualified bidder for this SKU",
      });

      const vt = vendorTotals.get(winner.vendor.vendorId)!;
      vt.skusWon += 1;
      vt.spend += spend;
    }
  }

  return { allocations, vendorTotals };
}

export function simulateAwardScenario(
  vendors: VendorSubmission[],
  rfx: RfxDocument,
  options: ScenarioOptions
): ScenarioResult {
  const qualityGated =
    options.mode === "quality_gated_split" ||
    options.mode === "single_vendor_best" ||
    options.mode === "resilient_70_30_split";

  const targetItems = rfx.lineItems.filter((item) =>
    options.subCategoryFilter && options.subCategoryFilter !== "ALL"
      ? item.subCategory === options.subCategoryFilter
      : true
  );
  const baselineSpendInr = targetItems.reduce(
    (s, i) => s + i.annualQty * i.lastYearRateInr,
    0
  );

  // Pass 1: Evaluate split assuming rebates apply
  const pass1 = runAllocationPass(vendors, rfx, options, new Set());
  const pass1Spend = pass1.allocations.reduce((s, a) => s + a.annualSpendInr, 0);

  // Check conditional volume-discount threshold clawbacks
  const clawedBackIds = new Set<string>();
  const rebateClawbackWarnings: string[] = [];

  for (const v of vendors) {
    const threshold = v.commercialTermsExtracted.rebateMinThresholdInr ?? 0;
    const rebatePct = v.commercialTermsExtracted.rebatePctOnEligibleLines ?? 0;
    if (threshold > 0 && rebatePct > 0) {
      const vt = pass1.vendorTotals.get(v.vendorId);
      if (vt && vt.spend > 0 && vt.spend < threshold) {
        clawedBackIds.add(v.vendorId);
      }
    }
  }

  const finalPass =
    clawedBackIds.size > 0
      ? runAllocationPass(vendors, rfx, options, clawedBackIds)
      : pass1;

  const totalLandedSpendInr = finalPass.allocations.reduce(
    (s, a) => s + a.annualSpendInr,
    0
  );

  if (clawedBackIds.size > 0) {
    const clawbackDelta = Math.round(totalLandedSpendInr - pass1Spend);
    for (const vid of clawedBackIds) {
      const v = vendors.find((x) => x.vendorId === vid)!;
      const vt = pass1.vendorTotals.get(vid)!;
      const threshold = v.commercialTermsExtracted.rebateMinThresholdInr!;
      const rebatePct = v.commercialTermsExtracted.rebatePctOnEligibleLines;
      rebateClawbackWarnings.push(
        `Rebate Threshold Clawback: ${v.shortName} was allocated ${formatInrCompact(vt.spend)} (< ${formatInrCompact(threshold)} minimum off-take), forfeiting the ${rebatePct}% volume discount (+${formatInrCompact(Math.max(0, clawbackDelta))} net cost impact after re-optimizing split).`
      );
    }
  }

  const savingsInr = Math.round(baselineSpendInr - totalLandedSpendInr);
  const savingsPct =
    baselineSpendInr > 0 ? +((savingsInr / baselineSpendInr) * 100).toFixed(2) : 0;

  const vendorBreakdown = Array.from(finalPass.vendorTotals.entries())
    .filter(([, v]) => v.spend > 0)
    .map(([vendorId, v]) => ({
      vendorId,
      vendorName: v.vendorName,
      skusWon: v.skusWon,
      annualSpendInr: Math.round(v.spend),
      sharePct:
        totalLandedSpendInr > 0 ? +((v.spend / totalLandedSpendInr) * 100).toFixed(1) : 0,
      qualityCleared: v.qualityCleared,
    }))
    .sort((a, b) => b.annualSpendInr - a.annualSpendInr);

  const names: Record<ScenarioOptions["mode"], string> = {
    single_vendor_best: "Single-Vendor Best Qualified Award",
    cheapest_per_line_unconstrained: "Unconstrained Cheapest-Per-Line (Ignores Quality Gate)",
    quality_gated_split: "Quality-Gated Cheapest-Per-Line Split",
    resilient_70_30_split: "Quality-Gated 70/30 Dual-Source Split",
  };

  const descriptions: Record<ScenarioOptions["mode"], string> = {
    single_vendor_best:
      "Awards 100% of all 30 SKUs to the lowest-cost quality-cleared full-coverage vendor.",
    cheapest_per_line_unconstrained:
      "Selects the lowest landed rate per SKU across all 5 vendors, including vendors who failed mandatory quality knockouts.",
    quality_gated_split:
      "Splits across vendors who cleared the Quality Questionnaire (score ≥75 & zero knockouts), picking the lowest landed rate per SKU.",
    resilient_70_30_split:
      "Allocates 70% to the lowest quality-cleared vendor and 30% to the qualified runner-up per SKU for supply continuity.",
  };

  return {
    scenarioName: names[options.mode],
    description: descriptions[options.mode],
    qualityGated,
    coveredSkus: finalPass.allocations.length,
    totalSkus: targetItems.length,
    totalLandedSpendInr: Math.round(totalLandedSpendInr),
    baselineSpendInr: Math.round(baselineSpendInr),
    savingsInr,
    savingsPct,
    rebateClawbackWarnings,
    workingCapitalIncluded: !!options.includeWorkingCapital,
    customsDutyIncluded: !!options.includeCustomsDuty,
    vendorBreakdown,
    missingSkuHandling:
      finalPass.allocations.length === targetItems.length
        ? "100% of SKUs covered across selected vendor pool."
        : `${targetItems.length - finalPass.allocations.length} SKUs unquoted in selected pool.`,
    allocations: finalPass.allocations,
  };
}

export function formatInrCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}
