import { loadConfig } from '../config.js';
import { loadDataset } from '../data/loader.js';
import { buildPlan } from '../domain/plan-builder.js';

const config = loadConfig();
const dataset = loadDataset(config.datasetDir);
const expected = new Map(dataset.sampleOutputs.map((row) => [row.case_id, row]));

for (const request of dataset.sampleRequests) {
  const sample = expected.get(request.case_id);
  if (!sample) continue;
  const plan = buildPlan(dataset, request);
  const expCreative = JSON.parse(sample.creative_recommendations_json) as unknown[];
  const expComparisons = JSON.parse(sample.comparisons_json) as unknown[];
  const expEvidence = JSON.parse(sample.evidence_refs_json) as unknown[];
  if (expCreative.length === 0 && expComparisons.length === 0) continue;
  console.log('='.repeat(110));
  console.log(request.case_id, '|', request.question.slice(0, 260));
  console.log('--- expected creative:', JSON.stringify(expCreative));
  console.log('--- mine     creative:', JSON.stringify(plan.creative_recommendations));
  console.log('--- expected comparisons:', JSON.stringify(expComparisons));
  console.log('--- mine     comparisons:', JSON.stringify(plan.comparisons));
  console.log('--- expected evidence count:', expEvidence.length, 'mine:', plan.evidence_refs.length);
  console.log('--- expected rationale:', sample.rationale.slice(0, 500));
  console.log('--- mine rationale:', plan.rationale.slice(0, 500));
}
