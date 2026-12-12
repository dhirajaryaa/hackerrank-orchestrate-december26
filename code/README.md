# Campaign allocation agent — December 2026 Orchestrate

Builds one funding plan per scored request in `marketing_requests.csv`: which ad
variant to fund in which eligible scope, how much, what evidence supports it, and
what creative edit or A/B test to run next.

## Approach

The agent is hybrid:

- **Deterministic core (allocations and metrics).** For each request it loads the
  campaign brief (`campaign_briefs/`), case scopes and caps (`case_scopes.sqlite`),
  ad limits (`ad_limits.sqlite`), creatives (`ads.sqlite`, `media/`), delivery
  (`delivery_report.sqlite`), outcome and secondary reports
  (`outcome_reports.sqlite`, `secondary_reports.sqlite`), completed comparisons
  (`ab_tests.sqlite`), and video segment engagement
  (`video_segment_metrics.sqlite`). Evidence is only taken from reports available
  by the request's `as_of` cutoff. Candidates are scored on the client's primary
  metric, filtered by the secondary-metric limit, scope caps, and ad limits, then
  funded greedily with fixed-option parsing when the request itself specifies
  bookable options (for example a two-market bundle with stated spends/outcomes).
  Unsupported spend stays unallocated.
- **Optional AI narrative (Gemini).** The model rewrites only the rationale,
  creative recommendations, and comparison wording from a supplied deterministic
  draft; it cannot change allocations, numbers, or IDs. Output is schema-validated
  (`zod`); on any failure the deterministic draft is kept. With no API key or
  `--offline`, the run is fully deterministic.

Completed A/B tests are reported with both arms, what varied, what was held fixed,
per-arm primary/secondary results, and whether the secondary limit was met.
Proposed tests state arms, varied element, held-fixed controls, and a decision
rule; when the request prices a test, both arms plus fees are costed against the
budget left after rollout (`estimated_cost_usd`, `available_for_test_usd`,
`fits_budget`, and `fits_deadline` when a result deadline is given).

## Setup

Requires Node.js >= 22.5. The solution expects the checkout layout below (the
kickoff `dataset/` is **not** included in `code.zip`):

```text
<checkout>/
  dataset/          supplied kickoff inputs
  output.csv        generated here
  code/             this directory (extracted code.zip)
    .env            optional, from env.sample
```

```bash
npm ci
cp env.sample .env   # optional; fill GEMINI_API_KEY for live AI narrative
```

## Reproduce `output.csv`

One command (from this `code/` directory):

```bash
npm run run
```

Equivalent explicit forms:

```bash
npx tsx src/index.ts --all            # AI-enriched run, writes ../output.csv
npx tsx src/index.ts --all --offline  # deterministic only, same allocations/metrics
npm run run:sample                    # 37 worked samples; checks allocations + metrics vs dataset/sample_output.csv
```

Each run also writes run artifacts to `../.run/` (`run.json` token usage,
`plans.jsonl` scored agent traces).

## Evaluator

```bash
npm run eval
```

Writes `../.run/validation.json` and `../.run/evaluation.md` (one verdict per
case). The submitted copy is at `evaluation/evaluation.md`. Checks, per case:

- **Evidence:** cited source IDs belong to the case; the plan cites the request
  summary, eligible scopes, candidate outcome/secondary reports, ad limits, and
  funded deliveries.
- **Reasoning:** decision metrics cover the case candidates, use the request's
  secondary operator/limit, keep pending values `null`, and reconcile to budget.
- **Decision:** funded placements are eligible delivered campaign ads; allocations
  respect scope caps, ad limits, and the shared cap; a secondary-limit failure is
  never funded.
- **Comparisons:** proposed tests have arms, a varied element, held-fixed controls,
  a decision rule, and internally consistent cost/timing fields.

## Token usage and cost

`evaluation/usage_report.md` is generated from the final full-dataset run's
`../.run/run.json`: provider/model, calls, input/output tokens, cache hits,
failures, totals and per-request averages, and estimated cost. The configured
model is Google Gemini (`gemini-3.5-flash-lite`, free tier in this run, so
estimated cost is $0). AI responses are cached under `.cache/gemini/` keyed by
prompt hash, so reruns with a warm cache reproduce the same narratives without
new calls; cache hits are counted in the usage report. Live calls are spaced at
`GEMINI_RPM` (default 15) to respect free-tier rate limits.

## Nondeterminism

Allocations, metrics, caps, and eligibility are deterministic. Only the optional
Gemini narrative varies (temperature 0.2); `--offline` removes even that. AI
failures never block output — the deterministic draft is used and the failure is
counted in the usage report.
