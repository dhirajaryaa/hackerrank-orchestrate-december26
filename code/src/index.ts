import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'csv-stringify/sync';
import { loadConfig, logger } from './config.js';
import { loadDataset } from './data/loader.js';
import { buildCaseContext } from './domain/metrics.js';
import { buildPlan } from './domain/plan-builder.js';
import { createGeminiClient, type AiUsage } from './gemini/client.js';
import type { Plan, RequestRow } from './domain/schemas.js';
import { planToRow } from './output.js';

type Args = {
  mode: 'all' | 'sample';
  caseId: string | null;
  out: string | null;
  offline: boolean;
  noAi: boolean;
  limit: number;
  concurrency: number;
};

function parseArgs(argv: string[]): Args {
  const args: Args = {
    mode: 'all',
    caseId: null,
    out: null,
    offline: false,
    noAi: false,
    limit: 0,
    concurrency: 0,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === '--sample') args.mode = 'sample';
    else if (arg === '--all') args.mode = 'all';
    else if (arg === '--offline') args.offline = true;
    else if (arg === '--no-ai') args.noAi = true;
    else if (arg === '--case') args.caseId = argv[++index] ?? null;
    else if (arg === '--out') args.out = argv[++index] ?? null;
    else if (arg === '--limit') args.limit = Number(argv[++index] ?? 0);
    else if (arg === '--concurrency') args.concurrency = Number(argv[++index] ?? 0);
    else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage: tsx src/index.ts [options]',
          '',
          '  --all             Run the scored marketing_requests.csv (default)',
          '  --sample          Run sample_marketing_requests.csv',
          '  --case <id>       Run one case',
          '  --out <path>      Output CSV path',
          '  --limit <n>       Limit cases (development)',
          '  --offline         Never call Gemini; use deterministic narrative',
          '  --no-ai           Alias for --offline',
          '  --concurrency <n> Gemini concurrency (default 4)',
        ].join('\n'),
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig({ offline: args.offline || args.noAi, caseLimit: args.limit });
  const log = logger(config.logLevel);
  const dataset = loadDataset(config.datasetDir);
  const baseRequests = args.mode === 'sample' ? dataset.sampleRequests : dataset.requests;
  let requests: RequestRow[] = baseRequests;
  if (args.caseId) {
    requests = requests.filter((request) => request.case_id === args.caseId);
    if (requests.length === 0) {
      requests = [...dataset.requests, ...dataset.sampleRequests].filter((request) => request.case_id === args.caseId);
    }
  }
  if (args.limit > 0) requests = requests.slice(0, args.limit);
  if (requests.length === 0) throw new Error('No requests selected.');

  const outputPath =
    args.out ??
    (args.mode === 'sample' ? path.join(config.artifactsDir, 'sample_output.csv') : config.outputCsv);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.mkdirSync(config.artifactsDir, { recursive: true });

  const gemini = createGeminiClient(config, log);
  const concurrency = Math.max(1, args.concurrency || config.gemini.concurrency);
  log.info(
    `Running ${requests.length} ${args.mode} case(s); model=${gemini.model}; AI ${gemini.enabled ? 'enabled' : 'disabled (deterministic fallback)'}; concurrency=${concurrency}`,
  );

  const started = Date.now();
  const plans: Plan[] = new Array(requests.length);
  let nextIndex = 0;
  let completed = 0;
  const failures: Array<{ case_id: string; error: string }> = [];

  async function worker(): Promise<void> {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= requests.length) return;
      const request = requests[index]!;
      const plan = buildPlan(dataset, request, { aiNarrative: null });
      plans[index] = plan;
      if (gemini.enabled) {
        try {
          const ai = await gemini.enrich(
            buildCaseContext(dataset, request),
            {
              rationale: plan.rationale,
              creativeIds: plan.creative_recommendations.map((item) => item.ad_variant_id ?? ''),
              comparisonIds: plan.comparisons.map((item) => item.comparison_id ?? ''),
            },
          );
          if (ai.narrative) {
            const enriched = buildPlan(dataset, request, { aiNarrative: ai.narrative });
            plans[index] = enriched;
          }
        } catch (error) {
          failures.push({ case_id: request.case_id, error: (error as Error).message });
          log.warn(`AI enrichment crashed for ${request.case_id}; keeping deterministic plan.`);
        }
      }
      completed += 1;
      if (completed % 25 === 0 || completed === requests.length) {
        log.info(`Completed ${completed}/${requests.length}`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, requests.length) }, () => worker()));

  const rows = plans.map((plan) => planToRow(plan));
  const csv = stringify(rows, {
    header: true,
    columns: [
      'case_id',
      'allocations_json',
      'unallocated_budget_usd',
      'decision_metrics_json',
      'creative_recommendations_json',
      'comparisons_json',
      'evidence_refs_json',
      'rationale',
    ],
  });
  fs.writeFileSync(outputPath, csv, 'utf8');

  const usage = gemini.usage();
  const usageReport = {
    mode: args.mode,
    cases: requests.length,
    model: gemini.model,
    ai_enabled: gemini.enabled,
    started_at: new Date(started).toISOString(),
    finished_at: new Date().toISOString(),
    duration_ms: Date.now() - started,
    usage: {
      calls: usage.calls,
      input_tokens: usage.inputTokens,
      output_tokens: usage.outputTokens,
      total_tokens: usage.totalTokens,
      cache_hits: usage.cached,
      failures: usage.failures,
    },
    case_failures: failures,
    output: outputPath,
  };
  fs.writeFileSync(
    path.join(config.artifactsDir, args.mode === 'sample' ? 'sample_run.json' : 'run.json'),
    `${JSON.stringify(usageReport, null, 2)}\n`,
    'utf8',
  );
  fs.writeFileSync(
    path.join(config.artifactsDir, args.mode === 'sample' ? 'sample_plans.jsonl' : 'plans.jsonl'),
    `${plans.map((plan) => JSON.stringify(plan)).join('\n')}\n`,
    'utf8',
  );

  log.info(`Wrote ${rows.length} rows to ${outputPath}`);
  log.info(
    `Usage: ${usage.calls} calls, ${usage.inputTokens} input, ${usage.outputTokens} output, ${usage.totalTokens} total, ${usage.cached} cache hits, ${usage.failures} failures`,
  );

  if (args.mode === 'sample') {
    compareWithWorkedSamples(plans, dataset.sampleOutputs, outputPath);
  }
}

function compareWithWorkedSamples(
  plans: Plan[],
  samples: Array<{ case_id: string; allocations_json: string; decision_metrics_json: string }>,
  outputPath: string,
): void {
  const expected = new Map(samples.map((row) => [row.case_id, row]));
  let allocMatches = 0;
  let metricMatches = 0;
  const diffCases: string[] = [];
  for (const plan of plans) {
    const sample = expected.get(plan.case_id);
    if (!sample) continue;
    const wantAlloc = JSON.parse(sample.allocations_json) as Array<{ ad_variant_id: string; scope: { scope_id: string }; allocation_usd: number }>;
    const wantKey = wantAlloc.map((item) => `${item.ad_variant_id}@${item.scope.scope_id}=${item.allocation_usd}`).sort().join('|');
    const gotKey = plan.allocations.map((item) => `${item.ad_variant_id}@${item.scope.scope_id}=${item.allocation_usd}`).sort().join('|');
    if (wantKey === gotKey) allocMatches += 1;
    else diffCases.push(plan.case_id);
    const wantMetrics = JSON.parse(sample.decision_metrics_json) as NeverMetric[];
    const canonical = (rows: NeverMetric[]) =>
      rows.map((row) => `${row.ad_variant_id}@${row.scope.scope_id}:${row.primary.value}/${row.primary.status}:${row.secondary.value}/${row.secondary.meets_limit}`).sort().join('|');
    if (canonical(wantMetrics) === canonical(plan.decision_metrics as NeverMetric[])) metricMatches += 1;
    else if (!diffCases.includes(plan.case_id)) diffCases.push(plan.case_id);
  }
  fs.writeFileSync(
    outputPath.replace(/\.csv$/, '.comparison.json'),
    `${JSON.stringify({ cases: plans.length, alloc_matches: allocMatches, metric_matches: metricMatches, diff_cases: diffCases }, null, 2)}\n`,
    'utf8',
  );
  console.log(`Worked-sample check: allocations ${allocMatches}/${plans.length}, decision metrics ${metricMatches}/${plans.length}`);
}

type NeverMetric = {
  ad_variant_id: string;
  scope: { scope_id: string };
  primary: { value: number | null; status: string };
  secondary: { value: number | null; meets_limit: boolean | null };
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

export type { AiUsage };
