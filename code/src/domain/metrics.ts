import type { Dataset } from '../data/loader.js';
import type {
  AbTestRow,
  AdLimitRow,
  AdRow,
  CaseScopeRow,
  DeliveryRow,
  OutcomeReportRow,
  RequestRow,
  SecondaryReportRow,
  VideoSegmentRow,
} from './schemas.js';
import type {
  Candidate,
  CaseContext,
  OutcomeSnapshot,
  SecondarySnapshot,
  SharedCapConstraint,
} from './model.js';

export function round2(value: number): number {
  if (!Number.isFinite(value)) return value;
  const sign = value < 0 ? -1 : 1;
  const magnitude = Math.abs(value);
  const scaled = magnitude * 100;
  const lower = Math.floor(scaled);
  const diff = scaled - lower;
  let rounded: number;
  if (Math.abs(diff - 0.5) < 1e-9) {
    rounded = lower % 2 === 0 ? lower : lower + 1;
  } else {
    rounded = Math.round(scaled);
  }
  return (sign * rounded) / 100;
}

export function roundMoney(value: number): number {
  return round2(value);
}

export function percent(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) return null;
  return round2((numerator / denominator) * 100);
}

export function money(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n/a';
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export function selectOutcomeSnapshot(dataset: Dataset, deliveryId: string, request: RequestRow): OutcomeSnapshot {
  const rows = (dataset.outcomesByDelivery.get(deliveryId) ?? []).filter((row) => row.reported_on <= request.as_of);
  const outcomeRows = rows.filter((row) => row.stage === 'outcome');
  const eventRows = outcomeRows.filter((row) => row.event === request.success_event);
  const pool = eventRows.length > 0 ? eventRows : outcomeRows;
  if (pool.length === 0) {
    return {
      status: 'unavailable',
      count: null,
      reportId: null,
      reportedOn: null,
      settlesOn: null,
      measurementDefinition: null,
    };
  }
  const latest = sortReports(pool).at(-1)!;
  return {
    status: latest.count === null ? 'pending' : 'confirmed',
    count: latest.count,
    reportId: latest.report_id,
    reportedOn: latest.reported_on,
    settlesOn: latest.settles_on,
    measurementDefinition: latest.measurement_definition,
  };
}

export function selectSecondarySnapshot(
  dataset: Dataset,
  deliveryId: string,
  request: RequestRow,
): SecondarySnapshot {
  const rows = (dataset.secondaryByDelivery.get(deliveryId) ?? []).filter(
    (row) => row.reported_on <= request.as_of && row.metric === request.secondary_metric,
  );
  if (rows.length === 0) {
    return {
      status: 'unavailable',
      value: null,
      numerator: null,
      denominator: null,
      reportId: null,
      reportedOn: null,
      settlesOn: null,
      windowDays: null,
      meetsLimit: null,
    };
  }
  const latest = sortSecondary(rows).at(-1)!;
  if (latest.numerator === null) {
    return {
      status: 'pending',
      value: null,
      numerator: null,
      denominator: latest.denominator,
      reportId: latest.report_id,
      reportedOn: latest.reported_on,
      settlesOn: latest.settles_on,
      windowDays: latest.window_days,
      meetsLimit: null,
    };
  }
  const value = percent(latest.numerator, latest.denominator ?? 0);
  const meetsLimit =
    value === null ? null : request.secondary_operator === '<=' ? value <= request.secondary_limit_pct : value >= request.secondary_limit_pct;
  return {
    status: value === null ? 'unavailable' : 'confirmed',
    value,
    numerator: latest.numerator,
    denominator: latest.denominator,
    reportId: latest.report_id,
    reportedOn: latest.reported_on,
    settlesOn: latest.settles_on,
    windowDays: latest.window_days,
    meetsLimit,
  };
}

function sortReports(rows: OutcomeReportRow[]): OutcomeReportRow[] {
  return [...rows].sort((a, b) => a.reported_on.localeCompare(b.reported_on) || a.report_id.localeCompare(b.report_id));
}

function sortSecondary(rows: SecondaryReportRow[]): SecondaryReportRow[] {
  return [...rows].sort((a, b) => a.reported_on.localeCompare(b.reported_on) || a.report_id.localeCompare(b.report_id));
}

export function selectAdLimit(dataset: Dataset, scopeId: string, adId: string, asOf: string): AdLimitRow | null {
  const rows = dataset.limitsByScopeAd.get(`${scopeId}|${adId}`) ?? [];
  const available = rows
    .filter((row) => row.effective_on <= asOf && row.reported_on <= asOf)
    .sort(
      (a, b) =>
        a.effective_on.localeCompare(b.effective_on) ||
        a.reported_on.localeCompare(b.reported_on) ||
        a.limit_id.localeCompare(b.limit_id),
    );
  return available.at(-1) ?? null;
}

function adLimitCap(limit: AdLimitRow | null): number | null {
  if (!limit) return null;
  if (limit.max_spend_usd !== null) return limit.max_spend_usd;
  if (limit.remaining_capacity !== null) return limit.remaining_capacity;
  return null;
}

export function parseContributionByAd(question: string): Map<string, number> {
  const result = new Map<string, number>();
  if (!/signed contribution|contribution per|value using the signed/i.test(question)) return result;
  const regex = /\$([\d,]+(?:\.\d+)?)(?:\s+per\s+[^$]{0,80}?)?\s+for\s+(ad_\d+)/gi;
  for (const match of question.matchAll(regex)) {
    const value = Number(match[1]?.replace(/,/g, ''));
    const adId = match[2];
    if (adId && Number.isFinite(value)) result.set(adId, value);
  }
  return result;
}

export function parseThresholdOutcomes(question: string): number | null {
  const match = question.match(/Require at least\s+(\d+)\s+confirmed outcomes/i);
  return match ? Number(match[1]) : null;
}

export function isFullBudgetAlternative(question: string): boolean {
  return /full-budget alternatives|reservations are full-budget alternatives/i.test(question);
}

export function parseSharedCapConstraint(
  question: string,
  dataset: Dataset,
  scopeIds: string[],
): SharedCapConstraint | null {
  const adsMatch = question.match(/shared cap covers\s+(ad_\d+)\s+and\s+(ad_\d+)\s+together/i);
  if (!adsMatch) return null;
  const adIds = [adsMatch[1], adsMatch[2]].filter((value): value is string => Boolean(value));
  if (adIds.length !== 2) return null;
  const amounts = [...question.matchAll(/\$([\d,]+(?:\.\d+)?)/g)].map((match) => Number(match[1]?.replace(/,/g, '')));
  if (amounts.length === 0) return null;
  const capUsd = amounts.at(-1)!;
  const relevantScopes = scopeIds.filter((scopeId) =>
    adIds.some((adId) => (dataset.deliveriesByScope.get(scopeId) ?? []).some((delivery) => delivery.ad_id === adId)),
  );
  return { adIds, capUsd, scopeIds: relevantScopes, evidenceText: adsMatch[0] };
}

export function buildCaseContext(dataset: Dataset, request: RequestRow): CaseContext {
  const scopes = dataset.scopesByCase.get(request.case_id) ?? [];
  const eligibleScopes = scopes.filter((scope) => scope.eligible === 1);
  const ineligibleScopes = scopes.filter((scope) => scope.eligible !== 1);
  const contributionByAd = parseContributionByAd(request.question);
  if (request.outcome_value_usd !== null && request.outcome_value_usd !== undefined) {
    // A request-level unit value applies to every candidate unless an ad-specific term overrides it.
    if (contributionByAd.size === 0) {
      // Keep the map empty and use the request-level value in candidate construction.
    }
  }

  const candidates: Candidate[] = [];
  for (const scope of eligibleScopes) {
    const deliveries = (dataset.deliveriesByScope.get(scope.scope_id) ?? []).filter(
      (delivery) => delivery.delivery_date <= request.as_of,
    );
    const byAd = new Map<string, DeliveryRow[]>();
    for (const delivery of deliveries) {
      const ad = dataset.adsById.get(delivery.ad_id);
      if (!ad || ad.ad_source !== 'campaign') continue;
      const existing = byAd.get(delivery.ad_id) ?? [];
      existing.push(delivery);
      byAd.set(delivery.ad_id, existing);
    }
    for (const [adId, adDeliveries] of byAd) {
      const ad = dataset.adsById.get(adId);
      if (!ad) continue;
      candidates.push(buildCandidate(dataset, request, scope, ad, adDeliveries, contributionByAd));
    }
  }
  candidates.sort((a, b) => a.scope.scope_id.localeCompare(b.scope.scope_id) || a.ad.ad_id.localeCompare(b.ad.ad_id));

  const testsById = new Map<string, AbTestRow[]>();
  for (const scope of scopes) {
    for (const test of dataset.testsByScope.get(scope.scope_id) ?? []) {
      if (test.reported_on > request.as_of) continue;
      const existing = testsById.get(test.comparison_id) ?? [];
      if (!existing.some((row) => row.arm_id === test.arm_id && row.delivery_id === test.delivery_id)) existing.push(test);
      testsById.set(test.comparison_id, existing);
    }
  }
  const tests = [...testsById.values()].flat();
  const relevantAds = [...new Set(candidates.map((candidate) => candidate.ad.ad_id))]
    .map((adId) => dataset.adsById.get(adId))
    .filter((ad): ad is AdRow => Boolean(ad));

  const videoSegments: VideoSegmentRow[] = [];
  for (const candidate of candidates) {
    for (const delivery of candidate.deliveries) {
      videoSegments.push(...(dataset.videoSegmentsByDelivery.get(delivery.delivery_id) ?? []));
    }
  }

  return {
    request,
    brief: dataset.briefsByCampaign.get(request.campaign_id) ?? null,
    scopes,
    eligibleScopes,
    ineligibleScopes,
    candidates,
    tests,
    relevantAds,
    videoSegments,
    contributionByAd,
    thresholdOutcomes: parseThresholdOutcomes(request.question),
    fullBudgetAlternatives: isFullBudgetAlternative(request.question),
    sharedCap: parseSharedCapConstraint(
      request.question,
      dataset,
      eligibleScopes.map((scope) => scope.scope_id),
    ),
  };
}

function buildCandidate(
  dataset: Dataset,
  request: RequestRow,
  scope: CaseScopeRow,
  ad: AdRow,
  deliveries: DeliveryRow[],
  contributionByAd: Map<string, number>,
): Candidate {
  const spendUsd = roundMoney(deliveries.reduce((sum, delivery) => sum + delivery.spend_usd, 0));
  const impressions = deliveries.reduce((sum, delivery) => sum + delivery.impressions, 0);
  const clicks = deliveries.reduce((sum, delivery) => sum + delivery.clicks, 0);
  const interactionsKnown = deliveries.every((delivery) => delivery.interactions !== null);
  const interactions = interactionsKnown
    ? deliveries.reduce((sum, delivery) => sum + (delivery.interactions ?? 0), 0)
    : null;
  const videoStartsKnown = deliveries.every((delivery) => delivery.video_starts !== null);
  const videoStarts = videoStartsKnown ? deliveries.reduce((sum, delivery) => sum + (delivery.video_starts ?? 0), 0) : null;

  const outcomeSnapshots = deliveries.map((delivery) => selectOutcomeSnapshot(dataset, delivery.delivery_id, request));
  const secondarySnapshots = deliveries.map((delivery) => selectSecondarySnapshot(dataset, delivery.delivery_id, request));
  const outcome = combineOutcomes(outcomeSnapshots);
  const secondary = combineSecondary(secondarySnapshots);

  const contributionValue =
    contributionByAd.get(ad.ad_id) ??
    (request.outcome_value_usd !== null && request.outcome_value_usd !== undefined ? request.outcome_value_usd : null);

  let primaryValue: number | null = null;
  let primaryUnit: 'USD' | 'count' = 'USD';
  let primaryStatus: Candidate['primaryStatus'] = outcome.status;
  let qualifyingOutcomes: number | null = outcome.status === 'confirmed' ? outcome.count : null;
  let netValue: number | null = null;
  let netPerDollar: number | null = null;

  if (outcome.status === 'confirmed' && outcome.count !== null) {
    if (request.objective === 'cost_per_outcome') {
      primaryValue = outcome.count > 0 ? round2(spendUsd / outcome.count) : null;
      primaryUnit = 'USD';
    } else if (request.objective === 'max_confirmed_outcomes') {
      primaryValue = outcome.count;
      primaryUnit = 'count';
    } else {
      if (contributionValue === null) {
        primaryStatus = 'unavailable';
        primaryValue = null;
      } else {
        netValue = round2(outcome.count * contributionValue - spendUsd);
        primaryValue = netValue;
        netPerDollar = spendUsd > 0 ? round2(netValue / spendUsd) : null;
      }
      primaryUnit = 'USD';
    }
  } else if (outcome.status === 'partial_window' && outcome.count !== null) {
    if (request.objective === 'cost_per_outcome') primaryValue = outcome.count > 0 ? round2(spendUsd / outcome.count) : null;
    else if (request.objective === 'max_confirmed_outcomes') primaryValue = outcome.count;
    else if (contributionValue !== null) {
      netValue = round2(outcome.count * contributionValue - spendUsd);
      primaryValue = netValue;
      netPerDollar = spendUsd > 0 ? round2(netValue / spendUsd) : null;
    }
  }

  const scopeCapUsd = scope.max_spend_usd;
  const adLimit = selectAdLimit(dataset, scope.scope_id, ad.ad_id, request.as_of);
  const adLimitCapUsd = adLimitCap(adLimit);
  let effectiveCapUsd: number | null = null;
  if (scopeCapUsd !== null && adLimitCapUsd !== null) effectiveCapUsd = Math.min(scopeCapUsd, adLimitCapUsd);
  else if (scopeCapUsd !== null) effectiveCapUsd = scopeCapUsd;
  else if (adLimitCapUsd !== null) effectiveCapUsd = adLimitCapUsd;

  let rankScore: number;
  if (request.objective === 'cost_per_outcome') rankScore = primaryValue ?? Number.POSITIVE_INFINITY;
  else if (request.objective === 'max_confirmed_outcomes') rankScore = qualifyingOutcomes === null ? Number.POSITIVE_INFINITY : -qualifyingOutcomes;
  else rankScore = netPerDollar === null ? Number.POSITIVE_INFINITY : -netPerDollar;

  const evidenceReportIds = [
    ...outcomeSnapshots.map((snapshot) => snapshot.reportId),
    ...secondarySnapshots.map((snapshot) => snapshot.reportId),
  ].filter((value): value is string => Boolean(value));

  return {
    key: `${scope.scope_id}|${ad.ad_id}`,
    ad,
    scope,
    deliveries,
    spendUsd,
    impressions,
    clicks,
    interactions,
    videoStarts,
    outcome,
    secondary,
    primaryName: request.objective,
    primaryValue,
    primaryUnit,
    primaryStatus,
    qualifyingOutcomes,
    contributionValue,
    netValue,
    netPerDollar,
    scopeCapUsd,
    adLimit,
    adLimitCapUsd,
    effectiveCapUsd,
    rankScore,
    evidenceReportIds: [...new Set(evidenceReportIds)],
    evidenceDeliveryIds: deliveries.map((delivery) => delivery.delivery_id),
    evidenceAdLimitIds: adLimit ? [adLimit.limit_id] : [],
  };
}

function combineOutcomes(snapshots: OutcomeSnapshot[]): OutcomeSnapshot {
  if (snapshots.length === 1) return snapshots[0]!;
  const pending = snapshots.some((snapshot) => snapshot.status === 'pending');
  const confirmed = snapshots.filter((snapshot) => snapshot.status === 'confirmed');
  const unavailable = snapshots.filter((snapshot) => snapshot.status === 'unavailable');
  const partial = snapshots.some((snapshot) => snapshot.status === 'partial_window');
  const count = confirmed.length > 0 ? confirmed.reduce((sum, snapshot) => sum + (snapshot.count ?? 0), 0) : null;
  let status: OutcomeSnapshot['status'];
  if (pending) status = 'pending';
  else if (confirmed.length === 0) status = 'unavailable';
  else if (partial || unavailable.length > 0) status = 'partial_window';
  else status = 'confirmed';
  const latest = [...snapshots]
    .filter((snapshot) => snapshot.reportedOn !== null)
    .sort((a, b) => (a.reportedOn ?? '').localeCompare(b.reportedOn ?? ''))
    .at(-1);
  return {
    status,
    count,
    reportId: latest?.reportId ?? null,
    reportedOn: latest?.reportedOn ?? null,
    settlesOn: latest?.settlesOn ?? null,
    measurementDefinition: latest?.measurementDefinition ?? null,
  };
}

function combineSecondary(snapshots: SecondarySnapshot[]): SecondarySnapshot {
  if (snapshots.length === 1) return snapshots[0]!;
  const pending = snapshots.some((snapshot) => snapshot.status === 'pending');
  const confirmed = snapshots.filter((snapshot) => snapshot.status === 'confirmed');
  const unavailable = snapshots.filter((snapshot) => snapshot.status === 'unavailable');
  if (pending) {
    const latest = [...snapshots].sort((a, b) => (a.reportedOn ?? '').localeCompare(b.reportedOn ?? '')).at(-1);
    return {
      status: 'pending',
      value: null,
      numerator: null,
      denominator: latest?.denominator ?? null,
      reportId: latest?.reportId ?? null,
      reportedOn: latest?.reportedOn ?? null,
      settlesOn: latest?.settlesOn ?? null,
      windowDays: latest?.windowDays ?? null,
      meetsLimit: null,
    };
  }
  if (confirmed.length === 0) return snapshots[0]!;
  const numerator = confirmed.reduce((sum, snapshot) => sum + (snapshot.numerator ?? 0), 0);
  const denominator = confirmed.reduce((sum, snapshot) => sum + (snapshot.denominator ?? 0), 0);
  const value = percent(numerator, denominator);
  const latest = [...snapshots].sort((a, b) => (a.reportedOn ?? '').localeCompare(b.reportedOn ?? '')).at(-1);
  return {
    status: unavailable.length > 0 ? 'partial_window' : 'confirmed',
    value,
    numerator,
    denominator,
    reportId: latest?.reportId ?? null,
    reportedOn: latest?.reportedOn ?? null,
    settlesOn: latest?.settlesOn ?? null,
    windowDays: latest?.windowDays ?? null,
    meetsLimit: null,
  };
}

export function isAllocatable(candidate: Candidate): boolean {
  if (candidate.primaryStatus !== 'confirmed') return false;
  if (candidate.primaryValue === null) return false;
  if (candidate.secondary.status !== 'confirmed') return false;
  if (candidate.secondary.meetsLimit !== true) return false;
  if (candidate.effectiveCapUsd !== null && candidate.effectiveCapUsd <= 0) return false;
  if (candidate.spendUsd <= 0) return false;
  if (candidate.primaryName === 'net_value' && (candidate.netValue === null || candidate.netValue <= 0)) return false;
  return true;
}

export function candidateLimit(candidate: Candidate, budget: number): number {
  return candidate.effectiveCapUsd ?? budget;
}

export function buildDecisionMetric(candidate: Candidate): {
  primary: {
    name: string;
    value: number | null;
    unit: string;
    status: Candidate['primaryStatus'];
  };
  secondary: {
    name: string;
    value: number | null;
    unit: string;
    status: Candidate['secondary']['status'];
    operator: '<=';
    limit: number;
    meets_limit: boolean | null;
    numerator?: number | null;
    denominator?: number | null;
  };
} {
  throw new Error('use plan builder');
}
