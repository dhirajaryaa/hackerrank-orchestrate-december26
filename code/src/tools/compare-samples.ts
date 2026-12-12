import { loadConfig } from '../config.js';
import { loadDataset } from '../data/loader.js';
import { buildPlan } from '../domain/plan-builder.js';

const config = loadConfig();
const dataset = loadDataset(config.datasetDir);
const expected = new Map(dataset.sampleOutputs.map((row) => [row.case_id, row]));

let allocMatch = 0;
let metricMatch = 0;
let total = 0;
const diffs: string[] = [];

for (const request of dataset.sampleRequests) {
  total += 1;
  const sample = expected.get(request.case_id);
  if (!sample) continue;
  const plan = buildPlan(dataset, request);
  const expAlloc = JSON.parse(sample.allocations_json) as Array<{ ad_variant_id: string; scope: { scope_id: string }; allocation_usd: number }>;
  const expUnalloc = Number(sample.unallocated_budget_usd);
  const got = plan.allocations
    .map((a) => `${a.ad_variant_id}@${a.scope.scope_id}=$${a.allocation_usd}`)
    .sort()
    .join(', ');
  const want = expAlloc
    .map((a) => `${a.ad_variant_id}@${a.scope.scope_id}=$${a.allocation_usd}`)
    .sort()
    .join(', ');
  const unallocOk = Math.abs(plan.unallocated_budget_usd - expUnalloc) < 0.005;
  if (got === want && unallocOk) allocMatch += 1;
  else diffs.push(`ALLOC ${request.case_id}: got [${got}] unalloc $${plan.unallocated_budget_usd} | want [${want}] unalloc $${expUnalloc}`);

  const expMetrics = JSON.parse(sample.decision_metrics_json) as Array<{
    ad_variant_id: string;
    scope: { scope_id: string };
    primary: { value: number | null; status: string };
    secondary: { value: number | null; meets_limit: boolean | null };
  }>;
  const canon = (rows: typeof expMetrics) =>
    rows
      .map((m) => `${m.ad_variant_id}@${m.scope.scope_id}|p=${m.primary.value}|ps=${m.primary.status}|s=${m.secondary.value}|m=${m.secondary.meets_limit}`)
      .sort()
      .join(';');
  if (canon(expMetrics) === canon(plan.decision_metrics as never)) metricMatch += 1;
  else {
    const mine = new Map((plan.decision_metrics as never as typeof expMetrics).map((m) => [`${m.ad_variant_id}@${m.scope.scope_id}`, m]));
    const missing = expMetrics.filter((m) => !mine.has(`${m.ad_variant_id}@${m.scope.scope_id}`));
    const extra = (plan.decision_metrics as never as typeof expMetrics).filter(
      (m) => !expMetrics.some((e) => `${e.ad_variant_id}@${e.scope.scope_id}` === `${m.ad_variant_id}@${m.scope.scope_id}`),
    );
    const valueDiffs = expMetrics.filter((m) => {
      const other = mine.get(`${m.ad_variant_id}@${m.scope.scope_id}`);
      return other && (other.primary.value !== m.primary.value || other.secondary.value !== m.secondary.value || other.secondary.meets_limit !== m.secondary.meets_limit);
    }).slice(0, 3).map((m) => {
      const other = mine.get(`${m.ad_variant_id}@${m.scope.scope_id}`)!;
      return `${m.ad_variant_id}@${m.scope.scope_id} p ${other.primary.value}/${m.primary.value} s ${other.secondary.value}/${m.secondary.value} m ${other.secondary.meets_limit}/${m.secondary.meets_limit}`;
    });
    diffs.push(`METRIC ${request.case_id}: missing ${missing.map((m) => `${m.ad_variant_id}@${m.scope.scope_id}`).join(',') || '-'} extra ${extra.map((m) => `${m.ad_variant_id}@${m.scope.scope_id}`).join(',') || '-'} vals ${valueDiffs.join(' ; ') || '-'}`);
  }
}

console.log(`alloc match ${allocMatch}/${total}, metric match ${metricMatch}/${total}`);
for (const diff of diffs.slice(0, 60)) console.log(diff);
