import { loadConfig } from '../config.js';
import { loadDataset } from '../data/loader.js';
import { buildPlan } from '../domain/plan-builder.js';

const config = loadConfig();
const dataset = loadDataset(config.datasetDir);
const stats = {
  total: 0,
  noAlloc: 0,
  unallocated: 0,
  fullBudget: 0,
  qualitative: 0,
  overBudget: 0,
  duplicatePlacement: 0,
  multiPerScope: 0,
  errors: [] as string[],
};
const noAllocCases: string[] = [];
const fullBudgetCases: string[] = [];
const multiCases: string[] = [];
const largeUnalloc: Array<{ id: string; unalloc: number; budget: number }> = [];

for (const request of dataset.requests) {
  stats.total += 1;
  try {
    const plan = buildPlan(dataset, request, { excludeAi: true } as never);
    const total = plan.allocations.reduce((sum, a) => sum + a.allocation_usd, 0);
    if (Math.abs(total + plan.unallocated_budget_usd - request.budget_usd) > 0.011) stats.overBudget += 1;
    const keys = new Set(plan.allocations.map((a) => `${a.ad_variant_id}|${a.scope.scope_id}`));
    if (keys.size !== plan.allocations.length) stats.duplicatePlacement += 1;
    const scopes = new Set(plan.allocations.map((a) => a.scope.scope_id));
    if (scopes.size !== plan.allocations.length) {
      stats.multiPerScope += 1;
      multiCases.push(`${request.case_id} ${plan.allocations.map((a) => `${a.ad_variant_id}@${a.scope.scope_id}=$${a.allocation_usd}`).join(' ')}`);
    }
    if (plan.allocations.length === 0) {
      stats.noAlloc += 1;
      noAllocCases.push(`${request.case_id} ${request.objective} $${request.budget_usd} | ${request.question.slice(0, 150)}`);
    }
    if (plan.unallocated_budget_usd > 0) stats.unallocated += 1;
    else if (plan.allocations.length > 0) fullBudgetCases.push(request.case_id);
    if (plan.creative_recommendations.length > 0 || plan.comparisons.length > 0) stats.qualitative += 1;
    if (plan.unallocated_budget_usd > request.budget_usd * 0.5 && plan.allocations.length > 0) {
      largeUnalloc.push({ id: request.case_id, unalloc: plan.unallocated_budget_usd, budget: request.budget_usd });
    }
  } catch (error) {
    stats.errors.push(`${request.case_id}: ${(error as Error).message}`);
  }
}

console.log(JSON.stringify(stats, null, 2));
console.log('--- no allocation cases');
for (const line of noAllocCases) console.log(line);
console.log('--- multi per scope');
for (const line of multiCases.slice(0, 40)) console.log(line);
console.log('--- large unallocated');
for (const row of largeUnalloc.slice(0, 40)) console.log(row.id, row.unalloc, '/', row.budget);
