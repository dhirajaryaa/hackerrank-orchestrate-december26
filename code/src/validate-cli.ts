import fs from 'node:fs';
import path from 'node:path';
import { parse as parseCsv } from 'csv-parse/sync';
import { loadConfig } from './config.js';
import { loadDataset } from './data/loader.js';
import type { Plan } from './domain/schemas.js';
import { summarizeVerdicts, validatePlans, type ValidationSummary } from './validate.js';

function readPlans(filePath: string): Plan[] {
  const rows = parseCsv(fs.readFileSync(filePath, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    relax_column_count: true,
  }) as Record<string, string>[];
  const plans: Plan[] = [];
  for (const row of rows) {
    try {
      plans.push({
        case_id: row.case_id ?? '',
        allocations: JSON.parse(row.allocations_json ?? '[]'),
        unallocated_budget_usd: Number(row.unallocated_budget_usd ?? 0),
        decision_metrics: JSON.parse(row.decision_metrics_json ?? '[]'),
        creative_recommendations: JSON.parse(row.creative_recommendations_json ?? '[]'),
        comparisons: JSON.parse(row.comparisons_json ?? '[]'),
        evidence_refs: JSON.parse(row.evidence_refs_json ?? '[]'),
        rationale: row.rationale ?? '',
      });
    } catch (error) {
      console.error(`Skipping malformed row ${row.case_id}: ${(error as Error).message}`);
    }
  }
  return plans;
}

function evaluationMarkdown(summary: ValidationSummary, inputPath: string): string {
  const lines: string[] = [];
  lines.push('# Agent evaluation');
  lines.push('');
  lines.push(`Input: \`${path.basename(inputPath)}\``);
  lines.push(`Cases checked: ${summary.total}`);
  lines.push('');
  lines.push('## What the evaluator checks');
  lines.push('');
  lines.push('- **Evidence:** every cited source ID must belong to the case; the plan must cite a request summary, eligible scopes, candidate outcome and secondary reports, ad limits, and funded deliveries.');
  lines.push('- **Reasoning:** decision metrics must cover the case candidates, use the request secondary operator and limit, keep null pending values, and reconcile allocations to the budget.');
  lines.push('- **Decision:** each funded placement must be an eligible, delivered campaign ad; allocations must respect scope caps, ad limits, and the shared cap; a secondary failure cannot be funded.');
  lines.push('- **Comparisons:** a proposed test needs arms, a varied element, held-fixed controls, a decision rule, and internally consistent cost and timing fields.');
  lines.push('');
  lines.push('## Verdicts');
  lines.push('');
  lines.push('| Case | Verdict | Allocation | Evidence | Notes |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const verdict of summary.verdicts) {
    const note = verdict.errors.length > 0 ? verdict.errors.join(' ') : verdict.warnings.slice(0, 2).join(' ') || 'All checks passed.';
    lines.push(
      `| ${verdict.case_id} | ${verdict.status} | ${escapeCell(verdict.allocation)} | ${escapeCell(verdict.evidence)} | ${escapeCell(note)} |`,
    );
  }
  lines.push('');
  lines.push(`**Summary:** ${summarizeVerdicts(summary)}`);
  lines.push('');
  return lines.join('\n');
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

function main(): void {
  const args = process.argv.slice(2);
  let input = '';
  let outJson = '';
  let outMd = '';
  let limit = 0;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]!;
    if (arg === '--input') input = args[++index] ?? '';
    else if (arg === '--out-json') outJson = args[++index] ?? outJson;
    else if (arg === '--out-md') outMd = args[++index] ?? outMd;
    else if (arg === '--limit') limit = Number(args[++index] ?? 0);
  }
  const config = loadConfig();
  if (!input) input = config.outputCsv;
  if (!outJson) outJson = path.join(config.artifactsDir, 'validation.json');
  if (!outMd) outMd = path.join(config.artifactsDir, 'evaluation.md');
  const dataset = loadDataset(config.datasetDir);
  const requests = limit > 0 ? dataset.requests.slice(0, limit) : dataset.requests;
  const plans = readPlans(input);
  const summary = validatePlans(dataset, plans, requests);
  fs.mkdirSync(path.dirname(outJson), { recursive: true });
  fs.mkdirSync(path.dirname(outMd), { recursive: true });
  fs.writeFileSync(outJson, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  fs.writeFileSync(outMd, evaluationMarkdown(summary, input), 'utf8');
  console.log(summarizeVerdicts(summary));
  console.log(`Wrote ${outJson} and ${outMd}`);
  const failures = summary.verdicts.filter((verdict) => verdict.status === 'FAIL').slice(0, 12);
  for (const failure of failures) {
    console.log(`FAIL ${failure.case_id}: ${failure.errors.join(' ')}`);
  }
  if (summary.fail > 0) process.exitCode = 1;
}

main();
