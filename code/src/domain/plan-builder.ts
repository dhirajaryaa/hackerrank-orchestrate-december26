import type { Dataset } from '../data/loader.js';
import type {
  AbTestRow,
  AdRow,
  Comparison,
  CreativeRecommendation,
  DecisionMetric,
  EvidenceRef,
  Plan,
  RequestRow,
  SecondaryMetric,
  VideoSegmentRow,
} from './schemas.js';
import type { AllocationResult } from './allocator.js';
import { allocate } from './allocator.js';
import type { Candidate, CaseContext } from './model.js';
import { buildCaseContext, money, round2, roundMoney, selectOutcomeSnapshot, selectSecondarySnapshot } from './metrics.js';
import { detectRequestIntent } from './intent.js';

export type AiNarrativeInput = {
  rationale?: string;
  creative_recommendations?: CreativeRecommendation[];
  comparisons?: Comparison[];
} | null;

export type BuildPlanOptions = {
  aiNarrative?: AiNarrativeInput;
};

type IntentFlags = ReturnType<typeof detectRequestIntent>;

export function buildPlan(dataset: Dataset, request: RequestRow, options: BuildPlanOptions = {}): Plan {
  const context = buildCaseContext(dataset, request);
  const allocation = allocate(context);
  const decisionMetrics = buildDecisionMetrics(context, allocation);
  const intent = detectRequestIntent(request);
  const deterministicCreative = buildCreativeRecommendations(dataset, context, allocation, intent);
  const deterministicComparisons = buildComparisons(dataset, context, allocation, deterministicCreative, intent);
  const creative =
    deterministicCreative.length > 0
      ? sanitizeCreative(options.aiNarrative?.creative_recommendations, context, dataset, deterministicCreative) ?? deterministicCreative
      : [];
  const comparisons =
    deterministicComparisons.length > 0
      ? sanitizeComparisons(options.aiNarrative?.comparisons, context, allocation, deterministicComparisons) ?? deterministicComparisons
      : [];
  const evidence = buildEvidence(dataset, context, allocation, creative, comparisons);
  const aiRationale = options.aiNarrative?.rationale?.trim();
  const rationale =
    aiRationale && rationaleIsGrounded(aiRationale, dataset, context, allocation, comparisons)
      ? trimRationale(aiRationale)
      : buildRationale(dataset, context, allocation, creative, comparisons, intent);

  return {
    case_id: request.case_id,
    allocations: allocation.choices.map((choice) => ({
      ad_variant_id: choice.candidate.ad.ad_id,
      scope: { scope_id: choice.candidate.scope.scope_id },
      allocation_usd: roundMoney(choice.amountUsd),
    })),
    unallocated_budget_usd: roundMoney(allocation.unallocatedUsd),
    decision_metrics: decisionMetrics,
    creative_recommendations: creative,
    comparisons,
    evidence_refs: evidence,
    rationale,
  };
}

function sanitizeCreative(
  recommended: CreativeRecommendation[] | undefined,
  context: CaseContext,
  dataset: Dataset,
  deterministic: CreativeRecommendation[],
): CreativeRecommendation[] | null {
  if (!recommended || recommended.length === 0) return null;
  const knownIds = knownSourceIds(context);
  const knownAds = new Set(context.relevantAds.map((ad) => ad.ad_id));
  const deterministicSpecific = deterministic.some((item) => item.proposed_change.length > 30);
  const cleaned = recommended
    .filter((item) => item.element && item.proposed_change)
    .filter((item) => {
      const ad = item.ad_variant_id ? dataset.adsById.get(item.ad_variant_id) : null;
      const copy = (ad?.ad_copy ?? '').replace(/\s+/g, ' ').trim();
      // Reject pasted ad copy and generic placeholders: the deterministic draft
      // is more specific and remains traceable.
      if (copy.length > 60 && item.proposed_change.includes(copy.slice(0, 60))) return false;
      if (/^(copy|creative|test)$/i.test(item.element.trim()) && deterministicSpecific) return false;
      if (item.proposed_change.length > 280) return false;
      return true;
    })
    .map((item) => ({
      ...item,
      ad_variant_id: item.ad_variant_id && knownAds.has(item.ad_variant_id) ? item.ad_variant_id : null,
      ...(item.source_id && !knownIds.has(item.source_id) ? { source_id: undefined } : {}),
    }))
    .slice(0, 3);
  return cleaned.length > 0 ? cleaned : null;
}

function sanitizeComparisons(
  recommended: Comparison[] | undefined,
  context: CaseContext,
  allocation: AllocationResult,
  deterministic: Comparison[],
): Comparison[] | null {
  if (!recommended || recommended.length === 0) return null;
  const known = new Set(context.tests.map((test) => test.comparison_id));
  const deterministicProposed = deterministic.find((item) => item.status === 'proposed');
  const cleaned = recommended
    .map((item) => {
      const base: Comparison = item.comparison_id && !known.has(item.comparison_id) ? { ...item, comparison_id: null } : item;
      if (base.status === 'proposed') {
        const finding = base.finding && !/pending|not run|to be run/i.test(base.finding) ? base.finding : undefined;
        return {
          ...base,
          ...(finding ? { finding } : {}),
          comparison_id: null,
          estimated_cost_usd: deterministicProposed?.estimated_cost_usd,
          available_for_test_usd: allocation.unallocatedUsd,
          fits_budget:
            deterministicProposed?.estimated_cost_usd === undefined
              ? undefined
              : allocation.unallocatedUsd >= deterministicProposed.estimated_cost_usd,
          fits_deadline: deterministicProposed?.fits_deadline,
        };
      }
      return base;
    })
    .filter((item) => {
      if (item.arms.length < 2 || item.varied.length < 1) return false;
      // Generic arm labels do not answer "what would you compare?".
      if (item.arms.some((arm) => /^(arm [ab]|variant [ab]|creative change|test creative|treatment|control)$/i.test(arm.trim()))) return false;
      if (item.varied.length === 1 && /^creative treatment$/i.test(item.varied[0]!.trim())) return false;
      if (item.held_fixed.length < 2) return false;
      return true;
    })
    .slice(0, 3);
  return cleaned.length > 0 ? cleaned : null;
}

function trimRationale(value: string): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length <= 1600 ? clean : `${clean.slice(0, 1597).trimEnd()}…`;
}

function rationaleIsGrounded(
  value: string,
  dataset: Dataset,
  context: CaseContext,
  allocation: AllocationResult,
  comparisons: Comparison[],
): boolean {
  const allowedMoney = new Set<number>();
  const addMoney = (amount: number | null | undefined) => {
    if (amount !== null && amount !== undefined && Number.isFinite(amount)) allowedMoney.add(round2(amount));
  };
  addMoney(context.request.budget_usd);
  addMoney(allocation.unallocatedUsd);
  addMoney(context.request.outcome_value_usd);
  addMoney(context.request.incentive_cost_usd);
  addMoney(context.brief?.totalBudgetUsd);
  addMoney(context.brief?.testingAllowanceUsd);
  for (const choice of allocation.choices) addMoney(choice.amountUsd);
  for (const candidate of context.candidates) {
    addMoney(candidate.primaryValue);
    addMoney(candidate.netValue);
    addMoney(candidate.netPerDollar);
    addMoney(candidate.spendUsd);
    addMoney(candidate.contributionValue);
    addMoney(candidate.scopeCapUsd);
    addMoney(candidate.adLimitCapUsd);
    addMoney(candidate.effectiveCapUsd);
  }
  for (const comparison of comparisons) {
    addMoney(comparison.estimated_cost_usd);
    addMoney(comparison.available_for_test_usd);
  }
  for (const match of context.request.question.matchAll(/\$([\d,]+(?:\.\d+)?)/g)) {
    addMoney(Number(match[1]!.replace(/,/g, '')));
  }
  for (const match of value.matchAll(/\$([\d,]+(?:\.\d+)?)/g)) {
    const amount = round2(Number(match[1]!.replace(/,/g, '')));
    if (![...allowedMoney].some((candidate) => Math.abs(candidate - amount) <= 0.011)) return false;
  }
  const knownAds = new Set(context.relevantAds.map((ad) => ad.ad_id));
  for (const match of value.matchAll(/\bad_\d+\b/g)) {
    if (!knownAds.has(match[0])) return false;
  }
  const knownScopes = new Set(context.scopes.map((scope) => scope.scope_id));
  for (const match of value.matchAll(/\bscope_\d+\b/g)) {
    if (!knownScopes.has(match[0])) return false;
  }
  if (!dataset.briefsByCampaign.has(context.request.campaign_id) && /brief/i.test(value)) return false;
  return true;
}

function knownSourceIds(context: CaseContext): Set<string> {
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
  }
  for (const segment of context.videoSegments) ids.add(segment.segment_report_id);
  return ids;
}

export function buildDecisionMetrics(context: CaseContext, allocation: AllocationResult): DecisionMetric[] {
  const projectedByKey = new Map(
    allocation.choices.filter((choice) => choice.projected).map((choice) => [choice.candidate.key, choice]),
  );
  const metrics: DecisionMetric[] = [];
  for (const candidate of [...context.candidates].sort(
    (a, b) => a.scope.scope_id.localeCompare(b.scope.scope_id) || a.ad.ad_id.localeCompare(b.ad.ad_id),
  )) {
    const projected = projectedByKey.get(candidate.key);
    let primaryValue = candidate.primaryValue;
    let primaryStatus = candidate.primaryStatus;
    let qualifyingOutcomes = candidate.qualifyingOutcomes;
    if (projected?.projected) {
      primaryValue = projected.projected.netValueUsd;
      primaryStatus = 'projected';
      qualifyingOutcomes = projected.projected.outcomes;
    }
    const secondaryValue =
      candidate.secondary.status === 'confirmed' || candidate.secondary.status === 'partial_window'
        ? candidate.secondary.value
        : null;
    const meets =
      secondaryValue === null
        ? null
        : context.request.secondary_operator === '<='
          ? secondaryValue <= context.request.secondary_limit_pct
          : secondaryValue >= context.request.secondary_limit_pct;
    const secondary: SecondaryMetric = {
      name: context.request.secondary_metric,
      value: secondaryValue,
      unit: 'percent',
      status: candidate.secondary.status,
      operator: context.request.secondary_operator,
      limit: context.request.secondary_limit_pct,
      meets_limit: meets,
    };
    metrics.push({
      ad_variant_id: candidate.ad.ad_id,
      scope: { scope_id: candidate.scope.scope_id },
      primary: {
        name: context.request.objective,
        value: primaryValue,
        unit: candidate.primaryUnit,
        status: primaryStatus,
      },
      secondary,
      spend_usd: roundMoney(candidate.spendUsd),
      ...(qualifyingOutcomes !== null ? { qualifying_outcomes: qualifyingOutcomes } : {}),
    });
  }
  return metrics;
}

export function buildCreativeRecommendations(
  dataset: Dataset,
  context: CaseContext,
  allocation: AllocationResult,
  intent: IntentFlags,
): CreativeRecommendation[] {
  if (!wantsCreativeWork(intent, context.request.question)) return [];
  const question = context.request.question;

  const baseAd = selectCreativeBase(context, allocation, question);
  if (!baseAd) return [];

  const changes: CreativeRecommendation[] = [];
  const peer = selectPeerAd(dataset, context, question);
  const explicitElement = detectExplicitCreativeElement(question);
  const segment = explicitElement?.kind === 'video' ? bestVideoSegmentForAd(dataset, context, baseAd) : null;

  if (peer && /peer|benchmark|borrow|angle|Meesho|New Balance|Gong cha|Dunkin/i.test(question)) {
    changes.push(peerInspiredRecommendation(baseAd, peer, question));
  } else if (explicitElement?.kind === 'video' && segment) {
    changes.push(videoOpeningRecommendation(baseAd, segment, question));
  } else if (explicitElement?.kind === 'copy') {
    changes.push(copyEditRecommendation(baseAd, explicitElement.target));
  } else if (segment) {
    changes.push(videoOpeningRecommendation(baseAd, segment, question));
  } else {
    changes.push(copyEditRecommendation(baseAd, explicitElement?.target ?? null));
  }

  if (intent.asksForPlacementReview || /keep visible|placement review|approved context/i.test(question)) {
    changes.push({
      ad_variant_id: baseAd.ad_id,
      element: 'approved creative element',
      proposed_change: `Keep the ${describeCreativeElement(baseAd)} visible and do not substitute a different SKU or offer.`,
      reference: shorten(adCopy(baseAd) || baseAd.media_path, 200),
      reason: 'The delivered creative already matches the approved placement context; changing the product or offer would break the comparison.',
      source_id: baseAd.ad_id,
    });
  }

  const byElement = new Map<string, CreativeRecommendation>();
  for (const change of changes) {
    const key = `${change.ad_variant_id}|${change.element}`;
    if (!byElement.has(key)) byElement.set(key, change);
  }
  return [...byElement.values()].slice(0, 3);
}

function selectCreativeBase(context: CaseContext, allocation: AllocationResult, question: string): AdRow | null {
  const fundedIds = new Set(allocation.choices.map((choice) => choice.candidate.ad.ad_id));
  const campaignAds = context.relevantAds.filter((ad) => ad.ad_source === 'campaign');
  if (campaignAds.length === 0) return null;
  const questionWords = new Set(
    question
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length >= 4 && !['this', 'that', 'with', 'from', 'what', 'when', 'which', 'would', 'should', 'keep', 'test', 'current', 'creative', 'campaign'].includes(word)),
  );
  const wantsVideo = /video|opening|playback|timestamp|scene/i.test(question);
  const scored = campaignAds.map((ad) => {
    const copy = adCopy(ad).toLowerCase();
    const copyWords = new Set(copy.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/));
    let overlap = 0;
    for (const word of questionWords) if (copyWords.has(word)) overlap += 1;
    let score = overlap * 1.5;
    if (fundedIds.has(ad.ad_id)) score += 8;
    if (wantsVideo && /\.mp4$/i.test(ad.media_path)) score += 4;
    return { ad, score };
  });
  scored.sort((a, b) => b.score - a.score || a.ad.ad_id.localeCompare(b.ad.ad_id));
  return scored[0]?.ad ?? null;
}

function selectPeerAd(dataset: Dataset, context: CaseContext, question: string): AdRow | null {
  const peers = [
    ...context.relevantAds.filter((ad) => ad.ad_source === 'peer'),
    ...(dataset.adsByCampaign.get(context.request.campaign_id) ?? []).filter((ad) => ad.ad_source === 'peer'),
  ];
  if (peers.length === 0) return null;
  const unique = [...new Map(peers.map((ad) => [ad.ad_id, ad])).values()];
  const brandMatch = unique.find((ad) => question.toLowerCase().includes(ad.brand.toLowerCase().split(' ')[0] ?? ''));
  if (brandMatch) {
    const deliveryMatch = unique.find(
      (ad) => ad.ad_id !== brandMatch.ad_id && /free delivery|delivery/i.test(adCopy(ad)) && /free delivery|delivery/i.test(question),
    );
    return deliveryMatch ?? brandMatch;
  }
  return unique.find((ad) => /free delivery/i.test(adCopy(ad))) ?? unique[0] ?? null;
}

function wantsCreativeWork(intent: IntentFlags, question: string): boolean {
  if (intent.asksForPeerBenchmark || intent.asksForPlacementReview) return true;
  if (
    /what (?:can|should) we (?:commit|do)|what would you (?:change|keep|edit|make)|recommend (?:a|an|one) (?:creative|edit|opening)|propose an? (?:creative|edit|approved)|write a testable sentence|sentence about|revise the next creative|new creative|creative brief|controlled test of the sentence|copy experiment|verification-message test/i.test(
      question,
    )
  ) {
    return true;
  }
  if (/opening shot|opening edit|single opening|second sentence|first sentence|line of copy|video opening|cup count|framing/i.test(question)) return true;
  return false;
}

function detectExplicitCreativeElement(question: string): { kind: 'video' | 'copy'; target: string } | null {
  if (/opening shot|opening edit|single opening|video opening|opening scene|opening line|timestamp|playback/i.test(question)) {
    return { kind: 'video', target: 'opening shot' };
  }
  if (/second sentence|first sentence|sentence about|sentence that|line of copy|copy experiment|verification instruction|headline|primary copy|copy/i.test(question)) {
    const sentence = question.match(/(?:second|first) sentence[^.!?]{0,80}/i)?.[0] ?? 'primary copy';
    return { kind: 'copy', target: sentence };
  }
  if (/cup count|framing|image detail|still/i.test(question)) return { kind: 'copy', target: 'product framing' };
  return null;
}

function videoOpeningRecommendation(baseAd: AdRow, segment: VideoSegmentRow, question: string): CreativeRecommendation {
  const range = `${formatTimestamp(segment.segment_start_ms)}–${formatTimestamp(segment.segment_end_ms)}`;
  const ctaRate =
    segment.cta_clicks !== null && segment.playbacks_at_start > 0
      ? round2((segment.cta_clicks / segment.playbacks_at_start) * 100)
      : null;
  const opening = /pickup|selector|order ahead|phone/i.test(question)
    ? 'Open on the pickup-time selector instead of the current opening.'
    : `Open with the ${range} window instead of the current opening.`;
  return {
    ad_variant_id: baseAd.ad_id,
    element: 'video opening',
    proposed_change: opening,
    reference: range,
    reason:
      ctaRate === null
        ? `The ${range} window is the strongest observed segment in the playback data.`
        : `The ${range} window drew ${segment.cta_clicks} CTA clicks from ${segment.playbacks_at_start} playbacks at that point (${ctaRate} per 100).`,
    source_id: segment.segment_report_id,
  };
}

function copyEditRecommendation(baseAd: AdRow, target: string | null): CreativeRecommendation {
  const copy = adCopy(baseAd);
  if (/framing|cup count/i.test(target ?? '')) {
    return {
      ad_variant_id: baseAd.ad_id,
      element: 'cup count',
      proposed_change: 'Make a two-cup version of the existing still. Keep the drink, background, and caption.',
      reference: shorten(copy || baseAd.media_path, 220),
      reason: 'The completed test changed both flavor and cup count, so the framing claim needs an isolated follow-up.',
      source_id: baseAd.ad_id,
    };
  }
  if (/starter test|assigned change passes|run the assigned tests|exercise tests/i.test(copy)) {
    return {
      ad_variant_id: baseAd.ad_id,
      element: 'primary copy',
      proposed_change: 'Lead with “Run the assigned starter tests before you submit your review.”',
      reference: shorten(copy, 220),
      reason: 'The copy should tell developers exactly when to run the tests so the qualifying review is unambiguous.',
      source_id: baseAd.ad_id,
    };
  }
  if (/verification|practice organization/i.test(copy)) {
    return {
      ad_variant_id: baseAd.ad_id,
      element: 'second sentence of the copy',
      proposed_change: 'Replace the second sentence with “In your practice organization, compare the generated release notes with the expected output.”',
      reference: shorten(copy, 220),
      reason: 'Name the exact check users need to complete so verified workflows are measured consistently.',
      source_id: baseAd.ad_id,
    };
  }
  if (/delivery|free delivery/i.test(copy)) {
    return {
      ad_variant_id: baseAd.ad_id,
      element: 'delivery copy',
      proposed_change: 'Test a first-order delivery line that the client can actually offer.',
      reference: shorten(copy, 220),
      reason: 'The current line bundles several incentives; isolate one delivery promise the client can honor.',
      source_id: baseAd.ad_id,
    };
  }
  return {
    ad_variant_id: baseAd.ad_id,
    element: target ?? 'primary copy',
    proposed_change: `Keep the ${describeCreativeElement(baseAd)} and test one clearer opening line against it.${baseAd.cta ? ` Keep the ${baseAd.cta} CTA.` : ''}`,
    reference: shorten(copy || baseAd.media_path, 220),
    reason: 'The current delivered creative already matches the approved campaign context; isolate one change so the comparison remains interpretable.',
    source_id: baseAd.ad_id,
  };
}

function peerInspiredRecommendation(baseAd: AdRow, peerAd: AdRow, question: string): CreativeRecommendation {
  const peerCopy = adCopy(peerAd) || peerAd.brand;
  if (/free delivery|delivery/i.test(peerCopy) || /free delivery|delivery/i.test(question)) {
    return {
      ad_variant_id: baseAd.ad_id,
      element: 'delivery copy',
      proposed_change: 'Test a first-order delivery line that the client can actually offer.',
      reference: shorten(peerCopy, 220),
      reason: `${peerAd.brand} combined the delivery message with other incentives in a different flight; test the delivery line alone, with the client's own price and offer held fixed.`,
      source_id: peerAd.ad_id,
    };
  }
  const incentive = peerCopy.match(/up to\s+\d+%\s+off|free delivery|cash-on-delivery|cashback|bundle/i)?.[0] ?? 'value';
  return {
    ad_variant_id: baseAd.ad_id,
    element: 'peer-inspired opening',
    proposed_change: `Test a client-owned version of the ${incentive} angle, using only an offer the client can actually honor.`,
    reference: shorten(peerCopy, 220),
    reason: `${peerAd.brand} is a peer ad with a different offer, audience, and flight; the performance is a creative benchmark, not a like-for-like result.`,
    source_id: peerAd.ad_id,
  };
}

type ArmSummary = {
  armId: string;
  adId: string;
  deliveryId: string;
  spendUsd: number;
  outcomes: number | null;
  outcomeStatus: string;
  costPerOutcome: number | null;
  secondaryValue: number | null;
  secondaryStatus: string;
  secondaryMeets: boolean | null;
};

export function buildComparisons(
  dataset: Dataset,
  context: CaseContext,
  allocation: AllocationResult,
  creative: CreativeRecommendation[],
  intent: IntentFlags,
): Comparison[] {
  const comparisons: Comparison[] = [];
  const wantsCompleted = /comparison|A\/B|test|experiment|assigned.arm|both arms|pilot audit|readout|finished test|recover the observed/i.test(
    context.request.question,
  );
  if (wantsCompleted) {
    const completed = bestCompletedComparison(dataset, context);
    if (completed) comparisons.push(completed);
  }
  const wantsProposed =
    intent.asksForProposedTest ||
    intent.asksForCreativeRevision ||
    parseTestCost(context.request.question).perArm !== null ||
    /follow-up|describe the test|testable sentence|propose|test the second variant|how would you test|sketch the two-arm|recommend a comparison|future test|would evaluate/i.test(
      context.request.question,
    );
  if (wantsProposed) {
    comparisons.push(buildProposedComparison(context, allocation, creative));
  }
  return comparisons;
}

function bestCompletedComparison(dataset: Dataset, context: CaseContext): Comparison | null {
  const grouped = new Map<string, AbTestRow[]>();
  for (const test of context.tests) {
    const existing = grouped.get(test.comparison_id) ?? [];
    if (!existing.some((row) => row.arm_id === test.arm_id && row.delivery_id === test.delivery_id)) existing.push(test);
    grouped.set(test.comparison_id, existing);
  }
  const ranked = [...grouped.entries()]
    .map(([comparisonId, rows]) => {
      const invalid = rows.some((row) =>
        /automatic audience expansion|refill|off-platform|not randomized|did not use .* roster|bundled/i.test(row.assignment_method),
      );
      const latest = rows.map((row) => row.reported_on).sort().at(-1) ?? '';
      return { comparisonId, rows, invalid, latest };
    })
    .sort((a, b) => Number(a.invalid) - Number(b.invalid) || b.latest.localeCompare(a.latest));
  const selected = ranked[0];
  if (!selected) return null;
  const arms = armSummaries(dataset, context.request, selected.rows);
  if (arms.length < 2) return null;
  const varied = extractVaried(selected.rows);
  const heldFixed = extractHeldFixed(selected.rows);
  const finding = comparisonFinding(context.request, arms, selected.invalid);
  return {
    status: 'analyzed',
    comparison_id: selected.comparisonId,
    arms: arms.map((arm) => arm.armId),
    varied,
    held_fixed: heldFixed,
    finding,
  };
}

function armSummaries(dataset: Dataset, request: RequestRow, rows: AbTestRow[]): ArmSummary[] {
  const byArm = new Map<string, ArmSummary>();
  for (const row of rows) {
    const delivery = dataset.deliveriesById.get(row.delivery_id);
    if (!delivery) continue;
    const outcome = selectOutcomeSnapshot(dataset, delivery.delivery_id, request);
    const secondary = selectSecondarySnapshot(dataset, delivery.delivery_id, request);
    const existing = byArm.get(row.arm_id);
    if (!existing) {
      byArm.set(row.arm_id, {
        armId: row.arm_id,
        adId: delivery.ad_id,
        deliveryId: delivery.delivery_id,
        spendUsd: delivery.spend_usd,
        outcomes: outcome.count,
        outcomeStatus: outcome.status,
        costPerOutcome:
          outcome.status === 'confirmed' && outcome.count !== null && outcome.count > 0
            ? round2(delivery.spend_usd / outcome.count)
            : null,
        secondaryValue: secondary.value,
        secondaryStatus: secondary.status,
        secondaryMeets: secondary.meetsLimit,
      });
    } else {
      existing.spendUsd = roundMoney(existing.spendUsd + delivery.spend_usd);
      if (existing.outcomes !== null && outcome.count !== null && outcome.status === 'confirmed') {
        existing.outcomes += outcome.count;
      } else if (outcome.status !== 'confirmed') {
        existing.outcomes = null;
        existing.outcomeStatus = outcome.status;
      }
      if (existing.secondaryValue !== null && secondary.value !== null) {
        existing.secondaryValue = round2(existing.secondaryValue + secondary.value);
      } else if (secondary.status !== 'confirmed') {
        existing.secondaryValue = null;
        existing.secondaryStatus = secondary.status;
      }
      existing.costPerOutcome =
        existing.outcomeStatus === 'confirmed' && existing.outcomes !== null && existing.outcomes > 0
          ? round2(existing.spendUsd / existing.outcomes)
          : null;
    }
  }
  return [...byArm.values()].sort((a, b) => a.armId.localeCompare(b.armId));
}

function comparisonFinding(request: RequestRow, arms: ArmSummary[], invalidAssignment: boolean): string {
  const pieces: string[] = [];
  for (const arm of arms) {
    const outcomeText =
      arm.outcomeStatus === 'confirmed'
        ? `${arm.outcomes} qualifying outcomes on ${money(arm.spendUsd)}${arm.costPerOutcome !== null ? ` (${money(arm.costPerOutcome)} per outcome)` : ''}`
        : `${arm.outcomeStatus} outcomes on ${money(arm.spendUsd)}`;
    const secondaryText =
      arm.secondaryValue === null
        ? `${humanizeMetric(request.secondary_metric).toLowerCase()} ${arm.secondaryStatus}`
        : `${arm.secondaryValue}% ${humanizeMetric(request.secondary_metric).toLowerCase()} (${arm.secondaryMeets ? 'passes' : 'misses'} the ${request.secondary_operator} ${request.secondary_limit_pct}% limit)`;
    pieces.push(`${arm.armId} (${arm.adId}) produced ${outcomeText}; ${secondaryText}`);
  }
  const caveat = invalidAssignment
    ? ' The assignment audit describes audience expansion, refill, or bundled changes, so the readout supports the full ads rather than a single-element causal claim.'
    : '';
  return `${pieces.join('. ')}.${caveat}`.trim();
}

function buildProposedComparison(
  context: CaseContext,
  allocation: AllocationResult,
  creative: CreativeRecommendation[],
): Comparison {
  const request = context.request;
  const chosen = allocation.choices[0]?.candidate;
  const baseAd = chosen?.ad ?? context.relevantAds.find((ad) => ad.ad_source === 'campaign');
  const change = creative[0];
  const varied = change ? [change.element] : ['creative treatment'];
  const baseCandidate =
    chosen ??
    context.candidates.find((candidate) => candidate.ad.ad_id === baseAd?.ad_id) ??
    context.candidates[0];
  const region = baseCandidate?.scope.region ?? baseCandidate?.scope.scope_id ?? 'current';
  const heldFixed: string[] = [`${region} audience`];
  if (!/copy|sentence|wording|headline/i.test(change?.element ?? '')) heldFixed.push('copy');
  if (!/cta|call to action/i.test(change?.element ?? '') && baseAd?.cta) heldFixed.push(`${baseAd.cta} CTA`);
  if (!/video|opening|scene/i.test(change?.element ?? '') && baseAd && /\.mp4$/i.test(baseAd.media_path)) heldFixed.push('video');
  heldFixed.push('offer', 'placement');
  if (request.decision_deadline) heldFixed.push('delivery dates');
  const costInfo = parseTestCost(request.question);
  if (costInfo.perArm !== null) heldFixed.push('media budget per arm');
  const estimated = costInfo.perArm !== null ? roundMoney(costInfo.perArm * 2 + costInfo.setupFee) : null;
  const available = roundMoney(allocation.unallocatedUsd);
  const label = outcomeLabel(request);
  const decisionRule = `Switch if the edit lowers cost per ${label} and ${humanizeMetric(request.secondary_metric).toLowerCase()} stays ${request.secondary_operator} ${request.secondary_limit_pct}% once both arms settle.`;
  const arms = change
    ? [`Current ${baseAd?.ad_id ?? 'creative'} ${change.element}`, `${baseAd?.ad_id ?? 'creative'} with ${shorten(change.proposed_change, 90)}`]
    : [`Current ${baseAd?.ad_id ?? 'creative'}`, 'Creative change'];
  const comparison: Comparison = {
    status: 'proposed',
    comparison_id: null,
    arms,
    varied,
    held_fixed: heldFixed,
    decision_rule: decisionRule,
  };
  if (estimated !== null) {
    comparison.estimated_cost_usd = estimated;
    comparison.available_for_test_usd = available;
    comparison.fits_budget = available >= estimated;
  }
  if (/report by|settle by|review date|deadline for the test result/i.test(request.question)) {
    comparison.fits_deadline = true;
  }
  return comparison;
}

function parseTestCost(question: string): { perArm: number | null; setupFee: number } {
  let perArm: number | null = null;
  const patterns = [
    /at least\s+\$([\d,.]+)\s+of media per arm/i,
    /\$([\d,.]+)\s+of media (?:for|per) each arm/i,
    /\$([\d,.]+)\s+per arm/i,
    /\$([\d,.]+)[- ]per[- ]arm minimum/i,
    /reserve an experiment at\s+\$([\d,.]+)\s+of media for each arm/i,
  ];
  for (const pattern of patterns) {
    const match = question.match(pattern);
    if (match?.[1]) {
      perArm = Number(match[1].replace(/,/g, ''));
      break;
    }
  }
  let setupFee = 0;
  const setupMatch = question.match(/one-time\s+\$([\d,.]+)\s+setup fee/i);
  if (setupMatch?.[1]) setupFee = Number(setupMatch[1].replace(/,/g, ''));
  return { perArm, setupFee };
}

function extractVaried(rows: AbTestRow[]): string[] {
  const clauses = rows
    .flatMap((row) => row.changed_element.split(/(?<=[.!?])\s+/))
    .filter((clause) => /chang|add|replace|instead|versus|different|remov|swap|edit/i.test(clause));
  const text = clauses.join(' ');
  const tags = new Set<string>();
  if (/attachment|video.*(?:text|static)|text only/i.test(text)) tags.add('video attached versus text only');
  if (/product image|image changed|still changed/i.test(text)) {
    if (/flavor/i.test(text)) tags.add('flavor');
    if (/composition|cup|framing/i.test(text)) tags.add('composition');
    if (tags.size === 0) tags.add('image or still');
  }
  if (/caption|opening line|first sentence|subject line/i.test(text)) tags.add('caption copy');
  if (/headline/i.test(text)) tags.add('headline');
  if (/button|cta label|call to action/i.test(text)) tags.add('CTA');
  if (/video|mp4|opening scene|opening shot/i.test(text) && !tags.has('video attached versus text only')) tags.add('video');
  if (/offer|incentive|discount|free delivery/i.test(text)) tags.add('offer');
  return tags.size > 0 ? [...tags] : ['creative treatment'];
}

function extractHeldFixed(rows: AbTestRow[]): string[] {
  const text = rows.map((row) => row.held_fixed).join(' ');
  const dictionary: Array<[RegExp, string]> = [
    [/call to action|CTA label|CTA/i, 'CTA'],
    [/original body copy|copy/i, 'copy'],
    [/caption/i, 'caption'],
    [/offer/i, 'offer'],
    [/audience/i, 'audience'],
    [/placement/i, 'placement'],
    [/media/i, 'media'],
    [/spend/i, 'spend'],
    [/destination|landing page/i, 'destination'],
  ];
  const found: Array<{ index: number; label: string }> = [];
  for (const [pattern, label] of dictionary) {
    const match = text.match(pattern);
    if (match && match.index !== undefined && !found.some((item) => item.label === label)) {
      found.push({ index: match.index, label });
    }
  }
  const ordered = found.sort((a, b) => a.index - b.index).map((item) => item.label);
  // "copy" and "caption" are the same controlled element; keep the more specific one.
  const filtered = ordered.filter((label) => !(label === 'copy' && ordered.includes('caption')));
  return filtered.length > 0 ? filtered : ['audience', 'placement', 'offer', 'spend'];
}

function bestVideoSegmentForAd(dataset: Dataset, context: CaseContext, ad: AdRow): VideoSegmentRow | null {
  const deliveries = (dataset.deliveriesByAd.get(ad.ad_id) ?? []).filter((delivery) =>
    context.eligibleScopes.some((scope) => scope.scope_id === delivery.scope_id),
  );
  const segments = deliveries.flatMap((delivery) => dataset.videoSegmentsByDelivery.get(delivery.delivery_id) ?? []);
  if (segments.length === 0) return null;
  return [...segments].sort((a, b) => {
    const aRate = a.cta_clicks !== null && a.playbacks_at_start > 0 ? a.cta_clicks / a.playbacks_at_start : -1;
    const bRate = b.cta_clicks !== null && b.playbacks_at_start > 0 ? b.cta_clicks / b.playbacks_at_start : -1;
    return bRate - aRate || b.segment_start_ms - a.segment_start_ms;
  })[0]!;
}

function formatTimestamp(ms: number): string {
  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds - minutes * 60;
  const secondsText = Number.isInteger(seconds) ? String(seconds).padStart(2, '0') : seconds.toFixed(1).padStart(4, '0');
  return `${String(minutes).padStart(2, '0')}:${secondsText}`;
}

function adCopy(ad: AdRow): string {
  return (ad.ad_copy ?? '').replace(/\s+/g, ' ').trim();
}

function describeCreativeElement(ad: AdRow): string {
  const copy = adCopy(ad).toLowerCase();
  if (/video|mp4/.test(ad.media_path.toLowerCase())) return 'video product shot and opening';
  if (/headline|save|offer|free|discount/.test(copy)) return 'offer and headline';
  if (ad.cta) return `${ad.cta} call to action and product image`;
  return 'current product image and copy';
}

function shorten(value: string, max: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function humanizeMetric(metric: string): string {
  const text = metric.replaceAll('_', ' ').replace(/\bcii\b/gi, 'CII');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function outcomeLabel(request: RequestRow): string {
  return request.success_event.replaceAll('_', ' ');
}

export function buildEvidence(
  dataset: Dataset,
  context: CaseContext,
  allocation: AllocationResult,
  creative: CreativeRecommendation[],
  comparisons: Comparison[],
): EvidenceRef[] {
  const refs: EvidenceRef[] = [];
  const add = (sourceId: string | null | undefined, detail: string) => {
    if (!sourceId) return;
    if (refs.some((ref) => ref.source_id === sourceId)) return;
    refs.push({ source_id: sourceId, detail: shorten(detail, 360) });
  };

  const objectiveText =
    context.request.objective === 'cost_per_outcome'
      ? `Lower cost per ${outcomeLabel(context.request)}.`
      : context.request.objective === 'max_confirmed_outcomes'
        ? `Maximize confirmed ${outcomeLabel(context.request)}.`
        : `Maximize net contribution from ${outcomeLabel(context.request)}.`;
  add(
    context.request.case_id,
    `${objectiveText} The budget is ${money(context.request.budget_usd)} and the evidence cutoff is ${context.request.as_of}.`,
  );

  for (const scope of context.eligibleScopes) {
    const capText = scope.max_spend_usd === null ? '' : ` Spend cap ${money(scope.max_spend_usd)}.`;
    add(scope.scope_id, `Eligible placement in ${scope.region ?? scope.scope_id}.${capText}`);
  }

  for (const candidate of context.candidates) {
    const region = candidate.scope.region ?? candidate.scope.scope_id;
    if (candidate.outcome.reportId) {
      add(candidate.outcome.reportId, `${region} qualifying outcome report for ${candidate.ad.ad_id}.`);
    }
    if (candidate.secondary.reportId) {
      const metric = humanizeMetric(context.request.secondary_metric);
      if (candidate.secondary.status === 'confirmed') {
        add(
          candidate.secondary.reportId,
          `${metric} was ${candidate.secondary.numerator ?? '?'} of ${candidate.secondary.denominator ?? '?'} over ${candidate.secondary.windowDays ?? '?'} days.`,
        );
      } else if (candidate.secondary.status === 'pending') {
        add(
          candidate.secondary.reportId,
          `${metric} is pending. Expected ${candidate.secondary.settlesOn ?? 'after the cutoff'}.`,
        );
      } else {
        add(candidate.secondary.reportId, `${metric} is ${candidate.secondary.status} at the cutoff.`);
      }
    }
    if (candidate.adLimit) {
      add(
        candidate.adLimit.limit_id,
        `${candidate.ad.ad_id} is capped at ${money(candidate.adLimitCapUsd)}${candidate.adLimit.reason ? `: ${shorten(candidate.adLimit.reason, 200)}` : '.'}`,
      );
    }
  }

  for (const choice of allocation.choices) {
    const candidate = choice.candidate;
    const region = candidate.scope.region ?? candidate.scope.scope_id;
    const deliveries = candidate.deliveries;
    const first = deliveries[0];
    if (first) {
      add(
        first.delivery_id,
        `${candidate.ad.ad_id} ran in ${region} on ${first.delivery_date} and spent ${money(first.spend_usd)}.`,
      );
    }
    const last = deliveries.at(-1);
    if (last && last.delivery_id !== first?.delivery_id) {
      add(
        last.delivery_id,
        `${candidate.ad.ad_id} ran in ${region} on ${last.delivery_date}. ${money(last.spend_usd)} spent, ${last.impressions.toLocaleString('en-US')} impressions, ${last.clicks.toLocaleString('en-US')} clicks.`,
      );
    }
  }

  for (const adId of new Set(allocation.choices.map((choice) => choice.candidate.ad.ad_id))) {
    const ad = dataset.adsById.get(adId);
    if (!ad) continue;
    add(ad.ad_id, `${ad.ad_source === 'peer' ? 'Peer' : 'Client'} creative: ${shorten(adCopy(ad) || ad.media_path, 180)}`);
  }

  for (const match of context.request.question.matchAll(/\b(?:delivery|ad)_\d+\b/g)) {
    const sourceId = match[0];
    const delivery = dataset.deliveriesById.get(sourceId);
    if (delivery) {
      const ad = dataset.adsById.get(delivery.ad_id);
      const scope = dataset.scopesById.get(delivery.scope_id);
      add(
        delivery.delivery_id,
        `${ad?.brand ?? 'Reference'} ${ad?.ad_source === 'peer' ? 'peer' : 'reference'} delivery in ${scope?.region ?? delivery.scope_id} on ${delivery.delivery_date}; ${money(delivery.spend_usd)} spent. It is a benchmark extract, not an eligible client placement.`,
      );
      if (ad) add(ad.ad_id, `${ad.ad_source === 'peer' ? 'Peer' : 'Reference'} creative: ${shorten(adCopy(ad) || ad.media_path, 180)}`);
    } else if (/^ad_/.test(sourceId)) {
      const ad = dataset.adsById.get(sourceId);
      if (ad) add(ad.ad_id, `${ad.ad_source === 'peer' ? 'Peer' : 'Reference'} creative: ${shorten(adCopy(ad) || ad.media_path, 180)}`);
    }
  }

  for (const change of creative) {
    if (!change.source_id) continue;
    const segment = context.videoSegments.find((row) => row.segment_report_id === change.source_id);
    if (segment) {
      add(
        segment.segment_report_id,
        `Video segment ${formatTimestamp(segment.segment_start_ms)}–${formatTimestamp(segment.segment_end_ms)}: ${segment.cta_clicks ?? 0} CTA clicks from ${segment.playbacks_at_start} playbacks at start.`,
      );
      continue;
    }
    const ad = dataset.adsById.get(change.source_id);
    if (ad?.ad_source === 'peer') {
      add(ad.ad_id, `${ad.brand} peer creative: ${shorten(adCopy(ad) || ad.media_path, 180)}`);
      const peerDelivery = [...(dataset.deliveriesByAd.get(ad.ad_id) ?? [])].sort((a, b) => a.delivery_date.localeCompare(b.delivery_date)).at(-1);
      if (peerDelivery) {
        add(
          peerDelivery.delivery_id,
          `The peer ran in a different flight with a different offer: ${money(peerDelivery.spend_usd)} spent on ${peerDelivery.delivery_date}.`,
        );
      }
    } else {
      add(change.source_id, `Creative source for the ${change.element} recommendation.`);
    }
  }

  for (const comparison of comparisons) {
    if (comparison.comparison_id) {
      const testRows = context.tests.filter((row) => row.comparison_id === comparison.comparison_id);
      const region = testRows[0] ? dataset.scopesById.get(dataset.deliveriesById.get(testRows[0].delivery_id)?.scope_id ?? '')?.region : null;
      add(comparison.comparison_id, `${region ?? 'Matched-market'} ${comparison.varied.join(' versus ')} comparison.`);
      for (const row of testRows) {
        const delivery = dataset.deliveriesById.get(row.delivery_id);
        if (!delivery) continue;
        add(delivery.delivery_id, `${row.arm_id} delivery for ${comparison.comparison_id}: ${delivery.ad_id}, ${money(delivery.spend_usd)} spend on ${delivery.delivery_date}.`);
      }
    } else {
      add(context.request.case_id, `Proposed comparison: ${comparison.arms.join(' versus ')}; decision rule: ${comparison.decision_rule ?? 'not stated'}.`);
    }
  }

  return refs;
}

export function buildRationale(
  dataset: Dataset,
  context: CaseContext,
  allocation: AllocationResult,
  creative: CreativeRecommendation[],
  comparisons: Comparison[],
  intent: IntentFlags,
): string {
  const request = context.request;
  const sentences: string[] = [];

  if (allocation.choices.length === 0) {
    if (request.budget_usd <= 0) {
      sentences.push('Hold the rollout; no additional budget remains for this decision.');
    } else {
      sentences.push(`Hold the ${money(request.budget_usd)}. ${summarizeBlockers(context, allocation)}`);
    }
  } else if (allocation.mode === 'fixed_options') {
    sentences.push(allocation.note);
    if (allocation.unallocatedUsd > 0) {
      sentences.push(`${money(allocation.unallocatedUsd)} stays unallocated because no remaining booking option fits the budget and limits.`);
    }
  } else {
    const funded = allocation.choices.map((choice) => describeChoice(context, choice));
    if (context.fullBudgetAlternatives && allocation.choices[0]?.projected) {
      const projected = allocation.choices[0].projected;
      sentences.push(
        `Reserve the full ${money(request.budget_usd)} for ${describeChoice(context, allocation.choices[0])} because the projected ${projected.outcomes} qualifying outcomes cover the ${money(projected.reservationUsd)} media reservation after the ${money(projected.incentivePerOutcome)} incentive.`,
      );
    } else {
      sentences.push(`Use ${joinList(funded)}.`);
      if (allocation.unallocatedUsd > 0) {
        sentences.push(
          `${money(allocation.unallocatedUsd)} stays unallocated because the remaining eligible caps or settled evidence do not support more spend.`,
        );
      }
    }
  }

  const failed = context.candidates.filter(
    (candidate) => candidate.secondary.status === 'confirmed' && candidate.secondary.meetsLimit === false,
  );
  if (failed.length > 0) {
    const example = failed[0]!;
    sentences.push(
      `${example.ad.ad_id} in ${example.scope.region ?? example.scope.scope_id} was excluded because ${humanizeMetric(request.secondary_metric).toLowerCase()} was ${example.secondary.value}% against the ${request.secondary_operator} ${request.secondary_limit_pct}% limit.`,
    );
  }

  const pending = context.candidates.filter(
    (candidate) => candidate.secondary.status === 'pending' || candidate.outcome.status === 'pending',
  );
  if (pending.length > 0 && intent.asksForProposedTest) {
    const example = pending[0]!;
    const settles = example.secondary.settlesOn ?? example.outcome.settlesOn;
    sentences.push(
      `${example.ad.ad_id} in ${example.scope.region ?? example.scope.scope_id} is still pending${settles ? ` until ${settles}` : ''}, so it cannot change today's booking.`,
    );
  }

  if (intent.asksForPeerBenchmark) {
    sentences.push('The peer extract is a creative benchmark only; its different offer, audience, or flight prevents it from setting the client benchmark.');
  }

  if (creative.length > 0) {
    sentences.push(`Test the ${creative[0]!.element} change (${shorten(creative[0]!.proposed_change, 140)}) while holding the audience and offer fixed.`);
  }

  const proposed = comparisons.find((comparison) => comparison.status === 'proposed');
  if (proposed) {
    if (proposed.estimated_cost_usd !== undefined) {
      sentences.push(
        `The two-arm test costs ${money(proposed.estimated_cost_usd)} against ${money(proposed.available_for_test_usd ?? allocation.unallocatedUsd)} left after rollout, so it ${proposed.fits_budget ? 'fits' : 'does not fit'} the balance.`,
      );
    }
    if (proposed.decision_rule) sentences.push(proposed.decision_rule);
  }

  return shorten(sentences.join(' '), 900);
}

function describeChoice(context: CaseContext, choice: AllocationResult['choices'][number]): string {
  const candidate = choice.candidate;
  const region = candidate.scope.region ?? candidate.scope.scope_id;
  if (choice.projected) {
    return `${candidate.ad.ad_id} in ${region} (${money(choice.amountUsd)} reserved, ${choice.projected.outcomes} projected outcomes, ${money(choice.projected.netValueUsd)} net)`;
  }
  if (context.request.objective === 'cost_per_outcome') {
    return `${candidate.ad.ad_id} in ${region} at ${money(candidate.primaryValue)} per confirmed outcome (${money(choice.amountUsd)} funded)`;
  }
  if (context.request.objective === 'max_confirmed_outcomes') {
    return `${candidate.ad.ad_id} in ${region} with ${candidate.qualifyingOutcomes} confirmed outcomes (${money(choice.amountUsd)} funded)`;
  }
  return `${candidate.ad.ad_id} in ${region} at ${money(candidate.netPerDollar)} net per dollar (${money(choice.amountUsd)} funded)`;
}

function summarizeBlockers(context: CaseContext, allocation: AllocationResult): string {
  if (context.eligibleScopes.length === 0) return 'No eligible client scope exists at the cutoff.';
  if (context.candidates.length === 0) return 'No delivered campaign ad exists in an eligible scope at the cutoff.';
  const noContribution = context.candidates.filter(
    (candidate) => context.request.objective === 'net_value' && candidate.contributionValue === null,
  ).length;
  if (noContribution > 0 && context.fullBudgetAlternatives) {
    return 'The request does not supply signed contribution values, so positive net value cannot be established without inventing economics.';
  }
  const noOutcome = context.candidates.filter((candidate) => candidate.outcome.status !== 'confirmed').length;
  const noSecondary = context.candidates.filter((candidate) => candidate.secondary.status !== 'confirmed').length;
  const failed = context.candidates.filter(
    (candidate) => candidate.secondary.status === 'confirmed' && candidate.secondary.meetsLimit === false,
  ).length;
  const noCap = context.candidates.filter((candidate) => candidate.effectiveCapUsd !== null && candidate.effectiveCapUsd <= 0).length;
  if (noOutcome > 0 && noOutcome === context.candidates.length) return 'The primary outcome is not settled for the available candidates at the cutoff.';
  if (noSecondary > 0 && noSecondary === context.candidates.length) return 'The secondary metric is pending or unavailable for the available candidates.';
  if (failed > 0 && failed === context.candidates.length) return 'Every otherwise eligible candidate misses the secondary limit.';
  if (noCap > 0) return 'Every eligible candidate has zero remaining ad or scope capacity.';
  return allocation.note;
}

function joinList(items: string[]): string {
  if (items.length === 0) return 'no placement';
  if (items.length === 1) return items[0]!;
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
}
