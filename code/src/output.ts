import type { OutputRow, Plan } from './domain/schemas.js';

export function planToRow(plan: Plan): OutputRow {
  return {
    case_id: plan.case_id,
    allocations_json: JSON.stringify(plan.allocations),
    unallocated_budget_usd: formatMoney(plan.unallocated_budget_usd),
    decision_metrics_json: JSON.stringify(plan.decision_metrics),
    creative_recommendations_json: JSON.stringify(plan.creative_recommendations),
    comparisons_json: JSON.stringify(plan.comparisons),
    evidence_refs_json: JSON.stringify(plan.evidence_refs),
    rationale: plan.rationale,
  };
}

export function formatMoney(value: number): string {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}
