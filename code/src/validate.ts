import type { Dataset } from './data/loader.js';
import type { EvidenceRef, Plan, RequestRow } from './domain/schemas.js';
import { buildCaseContext, isAllocatable, selectAdLimit } from './domain/metrics.js';
import { buildPlan } from './domain/plan-builder.js';
import type { AllocationResult } from './domain/allocator.js';
import { allocate } from './domain/allocator.js';

export type Verdict = {
  case_id: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  allocation: string;
  evidence: string;
  reasoning: string;
  decision: string;
  errors: string[];
  warnings: string[];
};

export type ValidationSummary = {
  total: number;
  pass: number;
  warn: number;
  fail: number;
  verdicts: Verdict[];
};

const EPSILON = 0.011;

export function validatePlans(dataset: Dataset, plans: Plan[], requests: RequestRow[]): ValidationSummary {
  const requestById = new Map(requests.map((request) => [request.case_id, request]));
  const planById = new Map(plans.map((plan) => [plan.case_id, plan]));
  const verdicts: Verdict[] = [];
  for (const request of requests) {
    const plan = planById.get(request.case_id);
    if (!plan) {
      verdicts.push({
        case_id: request.case_id,
        status: 'FAIL',
        allocation: 'missing row',
        evidence: 'not checked',
        reasoning: 'not checked',
        decision: 'not checked',
        errors: ['No output row for this case.'],
        warnings: [],
      });
      continue;
    }
    verdicts.push(validatePlan(dataset, request, plan));
  }
  for (const plan of plans) {
    if (!requestById.has(plan.case_id)) {
      verdicts.push({
        case_id: plan.case_id,
        status: 'FAIL',
        allocation: 'unexpected case',
        evidence: 'not checked',
        reasoning: 'not checked',
        decision: 'not checked',
        errors: ['Output row does not match a scored request.'],
        warnings: [],
      });
    }
  }
  return {
    total: verdicts.length,
    pass: verdicts.filter((verdict) => verdict.status === 'PASS').length,
    warn: verdicts.filter((verdict) => verdict.status === 'WARN').length,
    fail: verdicts.filter((verdict) => verdict.status === 'FAIL').length,
    verdicts,
  };
}

export function validatePlan(dataset: Dataset, request: RequestRow, plan: Plan): Verdict {
  const errors: string[] = [];
  const warnings: string[] = [];
  const context = buildCaseContext(dataset, request);
  const allocation = allocationFromPlan(plan);
  const deterministic = buildPlan(dataset, request);

  if (plan.case_id !== request.case_id) errors.push(`case_id ${plan.case_id} does not match request ${request.case_id}.`);

  // --- Budget and allocation integrity -------------------------------------
  const allocationSum = round2(plan.allocations.reduce((sum, item) => sum + item.allocation_usd, 0));
  if (Math.abs(allocationSum + plan.unallocated_budget_usd - request.budget_usd) > EPSILON) {
    errors.push(
      `Budget does not reconcile: allocations ${allocationSum} + unallocated ${plan.unallocated_budget_usd} != ${request.budget_usd}.`,
    );
  }
  if (plan.unallocated_budget_usd < -EPSILON) errors.push('Unallocated budget is negative.');
  const placementKeys = new Set<string>();
  for (const item of plan.allocations) {
    if (!Number.isFinite(item.allocation_usd) || item.allocation_usd <= 0) {
      errors.push(`${item.ad_variant_id}@${item.scope.scope_id} has a non-positive allocation.`);
    }
    const key = `${item.ad_variant_id}|${item.scope.scope_id}`;
    if (placementKeys.has(key)) errors.push(`Duplicate funded placement ${item.ad_variant_id}@${item.scope.scope_id}.`);
    placementKeys.add(key);

    const scope = dataset.scopesById.get(item.scope.scope_id);
    if (!scope) {
      errors.push(`Unknown scope ${item.scope.scope_id}.`);
      continue;
    }
    if (scope.case_id !== request.case_id) errors.push(`${item.scope.scope_id} does not belong to ${request.case_id}.`);
    if (scope.eligible !== 1) errors.push(`${item.scope.scope_id} is not eligible.`);
    const ad = dataset.adsById.get(item.ad_variant_id);
    if (!ad) {
      errors.push(`Unknown ad ${item.ad_variant_id}.`);
      continue;
    }
    if (ad.ad_source !== 'campaign') errors.push(`${item.ad_variant_id} is a peer ad, not a client campaign ad.`);
    const candidate = context.candidates.find(
      (row) => row.ad.ad_id === item.ad_variant_id && row.scope.scope_id === item.scope.scope_id,
    );
    if (!candidate) {
      errors.push(`${item.ad_variant_id}@${item.scope.scope_id} has no delivered campaign evidence at the cutoff.`);
      continue;
    }
    if (candidate.primaryStatus !== 'confirmed') {
      const fullBudget = context.fullBudgetAlternatives;
      if (!fullBudget) warnings.push(`${item.ad_variant_id}@${item.scope.scope_id} primary status is ${candidate.primaryStatus}.`);
    }
    if (candidate.secondary.status === 'confirmed' && candidate.secondary.meetsLimit === false) {
      errors.push(`${item.ad_variant_id}@${item.scope.scope_id} fails the secondary limit.`);
    }
    if (candidate.secondary.status === 'pending') {
      warnings.push(`${item.ad_variant_id}@${item.scope.scope_id} has a pending secondary report.`);
    }
    if (candidate.effectiveCapUsd !== null && item.allocation_usd > candidate.effectiveCapUsd + EPSILON) {
      errors.push(
        `${item.ad_variant_id}@${item.scope.scope_id} allocation ${item.allocation_usd} exceeds effective cap ${candidate.effectiveCapUsd}.`,
      );
    }
    if (scope.max_spend_usd === null) {
      warnings.push(`${item.scope.scope_id} has no separate scope cap; used the ad limit or budget.`);
    }
  }
  const perScope = new Map<string, number>();
  for (const item of plan.allocations) {
    perScope.set(item.scope.scope_id, round2((perScope.get(item.scope.scope_id) ?? 0) + item.allocation_usd));
  }
  for (const [scopeId, amount] of perScope) {
    const scope = dataset.scopesById.get(scopeId);
    if (scope?.max_spend_usd !== null && scope?.max_spend_usd !== undefined && amount > scope.max_spend_usd + EPSILON) {
      errors.push(`Scope ${scopeId} total ${amount} exceeds its cap ${scope.max_spend_usd}.`);
    }
  }
  if (context.sharedCap) {
    const shared = plan.allocations
      .filter(
        (item) =>
          context.sharedCap!.adIds.includes(item.ad_variant_id) &&
          context.sharedCap!.scopeIds.includes(item.scope.scope_id),
      )
      .reduce((sum, item) => sum + item.allocation_usd, 0);
    if (shared > context.sharedCap.capUsd + EPSILON) {
      errors.push(`Shared cap for ${context.sharedCap.adIds.join(' and ')} is ${context.sharedCap.capUsd}, but ${round2(shared)} was allocated.`);
    }
  }

  // --- Decision metrics ----------------------------------------------------
  const seen = new Set<string>();
  for (const metric of plan.decision_metrics) {
    const key = `${metric.ad_variant_id}|${metric.scope.scope_id}`;
    if (seen.has(key)) warnings.push(`Duplicate decision metric for ${key}.`);
    seen.add(key);
    const inside = context.candidates.some(
      (candidate) => candidate.ad.ad_id === metric.ad_variant_id && candidate.scope.scope_id === metric.scope.scope_id,
    );
    if (!inside) warnings.push(`Decision metric ${key} is not a candidate in this case.`);
    if (!['confirmed', 'pending', 'unavailable', 'partial_window', 'projected'].includes(metric.primary.status)) {
      errors.push(`Invalid primary status for ${key}: ${metric.primary.status}.`);
    }
    if (!['confirmed', 'pending', 'unavailable', 'partial_window', 'projected'].includes(metric.secondary.status)) {
      errors.push(`Invalid secondary status for ${key}: ${metric.secondary.status}.`);
    }
    if (metric.secondary.operator !== request.secondary_operator) errors.push(`Secondary operator for ${key} does not match the request.`);
    if (Math.abs(metric.secondary.limit - request.secondary_limit_pct) > EPSILON) {
      errors.push(`Secondary limit for ${key} does not match the request.`);
    }
    if (metric.secondary.value === null && metric.secondary.meets_limit !== null) {
      errors.push(`Secondary value is null for ${key} but meets_limit is not null.`);
    }
    if (metric.primary.status === 'confirmed' && metric.primary.value === null && request.objective !== 'net_value') {
      if ((metric.qualifying_outcomes ?? 0) > 0) warnings.push(`Confirmed primary value is null for ${key}.`);
    }
  }
  const expectedMetrics = deterministic.decision_metrics.length;
  if (plan.decision_metrics.length < expectedMetrics) {
    warnings.push(`Decision metrics cover ${plan.decision_metrics.length} of ${expectedMetrics} candidates.`);
  }

  // --- Evidence ------------------------------------------------------------
  const known = knownEvidenceIds(dataset, context);
  if (plan.evidence_refs.length === 0) errors.push('No evidence refs were supplied.');
  for (const ref of plan.evidence_refs) {
    if (!ref.source_id || !ref.detail) errors.push('An evidence ref is missing source_id or detail.');
    if (!known.has(ref.source_id) && !dataset.adsById.has(ref.source_id) && !dataset.deliveriesById.has(ref.source_id)) {
      warnings.push(`Evidence ref ${ref.source_id} is not linked to this case.`);
    }
  }
  for (const change of plan.creative_recommendations) {
    if (change.source_id && !known.has(change.source_id) && !dataset.adsById.has(change.source_id) && !dataset.deliveriesById.has(change.source_id)) {
      warnings.push(`Creative source ${change.source_id} is not linked to this case.`);
    }
    if (!change.element || !change.proposed_change) errors.push('A creative recommendation is missing element or proposed_change.');
  }
  for (const comparison of plan.comparisons) {
    if (comparison.comparison_id && !known.has(comparison.comparison_id)) {
      warnings.push(`Comparison ${comparison.comparison_id} is not present in this case.`);
    }
    if (comparison.arms.length < 1) errors.push('A comparison has no arms.');
    if (comparison.varied.length < 1) errors.push('A comparison has no varied element.');
    if (comparison.status === 'proposed' && !comparison.decision_rule) errors.push('A proposed comparison has no decision rule.');
    if (comparison.estimated_cost_usd !== undefined && comparison.available_for_test_usd !== undefined) {
      const expected = comparison.estimated_cost_usd <= comparison.available_for_test_usd + EPSILON;
      if (comparison.fits_budget !== expected) errors.push('fits_budget does not match estimated cost versus available budget.');
    }
  }
  if (!plan.rationale || plan.rationale.trim().length < 20) errors.push('Rationale is empty or too short.');
  if (plan.rationale.length > 1600) warnings.push(`Rationale is ${plan.rationale.length} characters; keep it brief.`);
  if (/NaN|undefined|Infinity/.test(plan.rationale)) errors.push('Rationale contains NaN, undefined, or Infinity.');

  // --- Decision sanity -----------------------------------------------------
  const fundedKeys = new Set(plan.allocations.map((item) => `${item.ad_variant_id}|${item.scope.scope_id}`));
  const noAllocationJustified =
    plan.allocations.length === 0 &&
    context.candidates.every((candidate) => !isAllocatable(candidate) || (context.thresholdOutcomes !== null && (candidate.qualifyingOutcomes ?? 0) < context.thresholdOutcomes));
  if (plan.allocations.length === 0 && !noAllocationJustified && !context.fullBudgetAlternatives) {
    warnings.push('No allocation was made even though at least one allocatable candidate exists.');
  }
  if (allocationSum > request.budget_usd + EPSILON) errors.push('Allocations exceed the request budget.');

  const objectiveSpecific = checkObjectiveConsistency(dataset, request, plan, context, fundedKeys, allocation);
  errors.push(...objectiveSpecific.errors);
  warnings.push(...objectiveSpecific.warnings);

  const status: Verdict['status'] = errors.length > 0 ? 'FAIL' : warnings.some((warning) => !/no separate scope cap|pending secondary/.test(warning)) ? 'WARN' : 'PASS';
  return {
    case_id: request.case_id,
    status,
    allocation:
      plan.allocations.length === 0
        ? `$0 allocated; $${plan.unallocated_budget_usd} held`
        : `${plan.allocations.length} placement(s), $${round2(allocationSum)} allocated, $${plan.unallocated_budget_usd} held`,
    evidence: `${plan.evidence_refs.length} refs, ${plan.decision_metrics.length} metric rows`,
    reasoning: errors.length === 0 ? 'metrics and caps reconcile' : `${errors.length} error(s)`,
    decision: errors.length === 0 ? 'within budget and limits' : 'needs correction',
    errors,
    warnings,
  };
}

function checkObjectiveConsistency(
  dataset: Dataset,
  request: RequestRow,
  plan: Plan,
  context: ReturnType<typeof buildCaseContext>,
  fundedKeys: Set<string>,
  allocation: AllocationResult,
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (plan.allocations.length === 0) return { errors, warnings };
  if (request.objective === 'net_value' && !context.fullBudgetAlternatives) {
    for (const item of plan.allocations) {
      const candidate = context.candidates.find(
        (row) => row.ad.ad_id === item.ad_variant_id && row.scope.scope_id === item.scope.scope_id,
      );
      if (candidate && candidate.contributionValue === null) {
        warnings.push(`Net value for ${item.ad_variant_id} uses no supplied contribution value.`);
      }
    }
  }
  // Greedy default: the funded set should not skip a strictly better allocatable placement with room.
  if (!context.fullBudgetAlternatives && !context.sharedCap && context.thresholdOutcomes === null) {
    const ranked = [...context.candidates]
      .filter((candidate) => isAllocatable(candidate))
      .sort((a, b) => a.rankScore - b.rankScore);
    const chosen = plan.allocations[0];
    if (chosen && ranked[0]) {
      const chosenCandidate = context.candidates.find(
        (row) => row.ad.ad_id === chosen.ad_variant_id && row.scope.scope_id === chosen.scope.scope_id,
      );
      if (chosenCandidate && chosenCandidate.scope.scope_id !== ranked[0].scope.scope_id) {
        // Different scopes are allowed when the top scope cannot absorb the budget.
        const topCap = ranked[0].effectiveCapUsd ?? request.budget_usd;
        if (topCap >= chosen.allocation_usd) {
          warnings.push(`The best-ranked candidate ${ranked[0].ad.ad_id}@${ranked[0].scope.scope_id} was skipped.`);
        }
      }
    }
  }
  return { errors, warnings };
}

function knownEvidenceIds(dataset: Dataset, context: ReturnType<typeof buildCaseContext>): Set<string> {
  const ids = new Set<string>([context.request.case_id]);
  for (const scope of context.scopes) ids.add(scope.scope_id);
  for (const candidate of context.candidates) {
    if (candidate.outcome.reportId) ids.add(candidate.outcome.reportId);
    if (candidate.secondary.reportId) ids.add(candidate.secondary.reportId);
    if (candidate.adLimit) ids.add(candidate.adLimit.limit_id);
    for (const delivery of candidate.deliveries) ids.add(delivery.delivery_id);
    ids.add(candidate.ad.ad_id);
  }
  for (const test of context.tests) {
    ids.add(test.comparison_id);
    ids.add(test.delivery_id);
    const delivery = dataset.deliveriesById.get(test.delivery_id);
    if (delivery) ids.add(delivery.ad_id);
  }
  for (const segment of context.videoSegments) ids.add(segment.segment_report_id);
  for (const scope of dataset.peerScopes) {
    if (context.request.question.includes(scope.scope_id)) ids.add(scope.scope_id);
  }
  for (const match of context.request.question.matchAll(/\b(?:delivery|ad)_\d+\b/g)) ids.add(match[0]);
  return ids;
}

function allocationFromPlan(plan: Plan): AllocationResult {
  return {
    choices: plan.allocations.map((item) => {
      const candidate = {
        ad: { ad_id: item.ad_variant_id },
        scope: { scope_id: item.scope.scope_id },
      } as never;
      return { candidate, amountUsd: item.allocation_usd };
    }),
    unallocatedUsd: plan.unallocated_budget_usd,
    mode: plan.comparisons.some((comparison) => comparison.status === 'proposed') ? 'default' : 'default',
    note: 'validated from output row',
  };
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Keep imports that the evaluator needs for its own consistency checks.
export { allocate, selectAdLimit };
export type { EvidenceRef };

export function summarizeVerdicts(summary: ValidationSummary): string {
  return `${summary.total} cases: ${summary.pass} pass, ${summary.warn} warn, ${summary.fail} fail.`;
}
