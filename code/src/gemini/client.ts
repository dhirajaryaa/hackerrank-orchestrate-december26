import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type { AppConfig } from '../config.js';
import { AiNarrativeSchema, type AiNarrative } from '../domain/schemas.js';
import type { CaseContext } from '../domain/model.js';
import { money } from '../domain/metrics.js';

export type AiUsage = {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cached: number;
  failures: number;
  model: string;
};

export type AiResult = {
  narrative: AiNarrative | null;
  usage: AiUsage;
  error?: string;
};

export type AiDraft = {
  rationale: string;
  creative_recommendations: Array<Record<string, unknown>>;
  comparisons: Array<Record<string, unknown>>;
};

export type GeminiClient = {
  enabled: boolean;
  model: string;
  enrich: (context: CaseContext, deterministic: AiDraft) => Promise<AiResult>;
  usage: () => AiUsage;
};

const SYSTEM_INSTRUCTION = `You are a senior marketing analyst. You write the qualitative parts of a budget decision.
Rules:
- Use only the supplied request, brief, candidate metrics, and evidence records. Never invent facts, numbers, ad IDs, scope IDs, report IDs, or creative details.
- Do not change the allocation. It is already computed from settled evidence and caps.
- Explain the objective, the secondary limit, why the funded placements won, and what blocks the rest.
- If evidence is pending or unavailable, say so plainly and do not treat it as confirmed.
- Creative recommendations must name a concrete element and quote or point to supplied ad copy, media, or a video timestamp.
- Proposed comparisons must state the arms, what varies, what stays fixed, and the primary/secondary result that would switch the plan. Include test cost fields only when supplied.
- Keep the rationale under 120 words. Keep each list to at most 2 entries unless the request clearly needs more.
- A deterministic draft is supplied. Keep its concrete numbers, dates, ad IDs, and test costs; improve the wording, do not invent new economics.
- Return JSON only, matching the schema.`;

function promptFor(context: CaseContext, deterministic: AiDraft): string {
  const request = context.request;
  const brief = context.brief;
  const candidates = context.candidates.slice(0, 24).map((candidate) => ({
    ad: candidate.ad.ad_id,
    scope: candidate.scope.scope_id,
    region: candidate.scope.region,
    audience: candidate.scope.audience,
    platform: candidate.scope.platform,
    channel: candidate.scope.channel,
    spend: candidate.spendUsd,
    outcomes: candidate.qualifyingOutcomes,
    outcome_status: candidate.outcome.status,
    primary_value: candidate.primaryValue,
    primary_unit: candidate.primaryUnit,
    net_value: candidate.netValue,
    net_per_dollar: candidate.netPerDollar,
    contribution_per_outcome: candidate.contributionValue,
    secondary_value: candidate.secondary.value,
    secondary_status: candidate.secondary.status,
    secondary_meets: candidate.secondary.meetsLimit,
    scope_cap: candidate.scopeCapUsd,
    ad_limit_cap: candidate.adLimitCapUsd,
    effective_cap: candidate.effectiveCapUsd,
    outcome_report: candidate.outcome.reportId,
    secondary_report: candidate.secondary.reportId,
    ad_limit: candidate.adLimit?.limit_id ?? null,
  }));
  const ads = context.relevantAds.slice(0, 16).map((ad) => ({
    ad: ad.ad_id,
    source: ad.ad_source,
    brand: ad.brand,
    copy: (ad.ad_copy ?? '').replace(/\s+/g, ' ').slice(0, 500) || null,
    cta: ad.cta,
    media: ad.media_path,
  }));
  const video = context.videoSegments.slice(0, 12).map((segment) => ({
    id: segment.segment_report_id,
    start_ms: segment.segment_start_ms,
    end_ms: segment.segment_end_ms,
    playbacks: segment.playbacks_at_start,
    cta_clicks: segment.cta_clicks,
  }));
  const tests = context.tests.slice(0, 16).map((test) => ({
    comparison: test.comparison_id,
    arm: test.arm_id,
    delivery: test.delivery_id,
    changed: test.changed_element,
    held_fixed: test.held_fixed,
    assignment: test.assignment_method,
  }));
  const payload = {
    case_id: request.case_id,
    campaign: request.campaign_id,
    question: request.question,
    as_of: request.as_of,
    deadline: request.decision_deadline,
    budget: request.budget_usd,
    objective: request.objective,
    success_event: request.success_event,
    outcome_value: request.outcome_value_usd,
    incentive_cost: request.incentive_cost_usd,
    secondary: { metric: request.secondary_metric, operator: request.secondary_operator, limit: request.secondary_limit_pct },
    brief: brief
      ? {
          title: brief.title,
          about: brief.about,
          primary_metric: brief.primaryMetric,
          qualifying_outcome: brief.qualifyingOutcome,
          total_budget: brief.totalBudgetUsd,
          testing_allowance: brief.testingAllowanceUsd,
          decision_deadline: brief.decisionDeadline,
        }
      : null,
    candidates,
    ads,
    video_segments: video,
    completed_tests: tests,
    deterministic_draft: deterministic,
  };
  return `Write the rationale and, only where the request asks for them, creative recommendations and comparisons for this case.\n\n${JSON.stringify(payload, null, 2)}`;
}

function hashKey(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryDelayMs(message: string): number | null {
  const retry = message.match(/retry in\s+([\d.]+)s/i) ?? message.match(/"retryDelay"\s*:\s*"([\d.]+)s"/i);
  if (!retry?.[1]) return null;
  const seconds = Number(retry[1]);
  return Number.isFinite(seconds) ? Math.ceil(seconds * 1000) + 750 : null;
}

function shortenError(message: string): string {
  const clean = message.replace(/\s+/g, ' ').trim();
  return clean.length <= 240 ? clean : `${clean.slice(0, 237)}…`;
}

export function createGeminiClient(config: AppConfig, logger: { warn: (m: string, e?: unknown) => void; info: (m: string, e?: unknown) => void }): GeminiClient {
  const { apiKey, model, temperature, maxOutputTokens, timeoutMs, maxRetries, rpm, cacheDir, offline } = config.gemini;
  const enabled = Boolean(apiKey) && !offline;
  const usage: AiUsage = { calls: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, cached: 0, failures: 0, model };
  if (!enabled) {
    return {
      enabled: false,
      model,
      async enrich() {
        return { narrative: null, usage };
      },
      usage: () => usage,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  const jsonSchema = z.toJSONSchema(AiNarrativeSchema, { io: 'output', target: 'draft-07' });
  fs.mkdirSync(cacheDir, { recursive: true });

  // Respect the provider's requests-per-minute budget. The free tier can be as
  // low as 15 RPM, so failed bursts are avoided rather than retried blindly.
  const intervalMs = Math.ceil(60_000 / rpm);
  let nextSlot = 0;
  async function acquireSlot(): Promise<void> {
    const now = Date.now();
    const slot = Math.max(now, nextSlot);
    nextSlot = slot + intervalMs;
    const wait = slot - now;
    if (wait > 0) await sleep(wait);
  }

  async function callOnce(prompt: string): Promise<{ text: string; input: number; output: number; total: number }> {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature,
        maxOutputTokens,
        responseMimeType: 'application/json',
        responseJsonSchema: jsonSchema,
        httpOptions: { timeout: timeoutMs },
      },
    });
    const text = response.text ?? '';
    const meta = response.usageMetadata;
    return {
      text,
      input: meta?.promptTokenCount ?? 0,
      output: meta?.candidatesTokenCount ?? 0,
      total: meta?.totalTokenCount ?? 0,
    };
  }

  return {
    enabled: true,
    model,
    usage: () => usage,
    async enrich(context, deterministic) {
      const prompt = promptFor(context, deterministic);
      const cachePath = path.join(cacheDir, `${model.replace(/[^a-z0-9._-]/gi, '_')}-${hashKey(prompt).slice(0, 32)}.json`);
      if (fs.existsSync(cachePath)) {
        try {
          const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8')) as { text: string; input: number; output: number; total: number };
          const parsed = AiNarrativeSchema.safeParse(JSON.parse(cached.text));
          if (parsed.success) {
            usage.cached += 1;
            usage.calls += 1;
            usage.inputTokens += cached.input;
            usage.outputTokens += cached.output;
            usage.totalTokens += cached.total;
            return { narrative: parsed.data, usage };
          }
        } catch {
          // corrupt cache: fall through to a live call
        }
      }

      let lastError = '';
      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        try {
          await acquireSlot();
          const result = await callOnce(prompt);
          usage.calls += 1;
          usage.inputTokens += result.input;
          usage.outputTokens += result.output;
          usage.totalTokens += result.total;
          const parsedJson = JSON.parse(result.text) as unknown;
          const parsed = AiNarrativeSchema.safeParse(parsedJson);
          if (!parsed.success) {
            lastError = `schema validation failed: ${parsed.error.issues.map((issue) => issue.path.join('.')).join(',')}`;
            usage.failures += 1;
            continue;
          }
          fs.writeFileSync(cachePath, JSON.stringify(result), 'utf8');
          return { narrative: parsed.data, usage };
        } catch (error) {
          lastError = (error as Error).message;
          if (attempt < maxRetries) {
            const retryDelay = parseRetryDelayMs(lastError);
            await sleep(retryDelay ?? Math.min(30_000, 1000 * 2 ** attempt));
          }
        }
      }
      usage.failures += 1;
      logger.warn(`Gemini enrichment failed for ${context.request.case_id}: ${shortenError(lastError)}`);
      return { narrative: null, usage, error: lastError };
    },
  };
}

export function summarizeUsage(usage: AiUsage, caseCount: number): string {
  const avgTokens = caseCount > 0 ? usage.totalTokens / caseCount : 0;
  return `${usage.calls} calls, ${usage.inputTokens} input tokens, ${usage.outputTokens} output tokens, ${usage.totalTokens} total (${avgTokens.toFixed(1)} per case), ${usage.cached} cache hits, ${usage.failures} failures on ${money(0)}`;
}
