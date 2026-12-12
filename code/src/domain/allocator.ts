import type { CaseScopeRow } from './schemas.js';
import type { Candidate, CaseContext } from './model.js';
import { candidateLimit, isAllocatable, percent, roundMoney } from './metrics.js';
import { extractSequentialScopeIds } from './intent.js';

export type ProjectedAllocation = {
  outcomes: number;
  contributionPerOutcome: number;
  incentivePerOutcome: number;
  netValueUsd: number;
  reservationUsd: number;
};

export type AllocationChoice = {
  candidate: Candidate;
  amountUsd: number;
  projected?: ProjectedAllocation;
  fixedOption?: FixedOptionProjection;
};

export type FixedOptionLeg = {
  adId: string;
  scopeId: string;
  amountUsd: number;
  outcomes: number;
  installs: number;
  uninstalls: number;
};

export type FixedOptionProjection = {
  label: string;
  legs: FixedOptionLeg[];
  outcomes: number;
  spendUsd: number;
  installs: number;
  uninstalls: number;
  secondaryValue: number | null;
};

export type AllocationMode = 'default' | 'sequential' | 'full_budget_alternative' | 'fixed_options' | 'none';

export type AllocationResult = {
  choices: AllocationChoice[];
  unallocatedUsd: number;
  mode: AllocationMode;
  note: string;
};

function thresholdPass(candidate: Candidate, context: CaseContext): boolean {
  if (context.thresholdOutcomes === null) return true;
  return candidate.qualifyingOutcomes !== null && candidate.qualifyingOutcomes >= context.thresholdOutcomes;
}

function baseCap(candidate: Candidate, budget: number): number {
  return Math.max(0, candidateLimit(candidate, budget));
}

function sharedCapApplies(context: CaseContext, candidate: Candidate): boolean {
  if (!context.sharedCap) return false;
  return (
    context.sharedCap.adIds.includes(candidate.ad.ad_id) &&
    context.sharedCap.scopeIds.includes(candidate.scope.scope_id)
  );
}

function sortCandidates(candidates: Candidate[]): Candidate[] {
  return [...candidates].sort(
    (a, b) =>
      a.rankScore - b.rankScore ||
      (b.qualifyingOutcomes ?? 0) - (a.qualifyingOutcomes ?? 0) ||
      a.ad.ad_id.localeCompare(b.ad.ad_id) ||
      a.scope.scope_id.localeCompare(b.scope.scope_id),
  );
}

export function allocate(context: CaseContext): AllocationResult {
  if (context.request.budget_usd <= 0) {
    return { choices: [], unallocatedUsd: 0, mode: 'none', note: 'No budget is available for this request.' };
  }
  if (context.candidates.length === 0) {
    return {
      choices: [],
      unallocatedUsd: roundMoney(context.request.budget_usd),
      mode: 'none',
      note: 'No eligible delivered campaign ad is available at the cutoff.',
    };
  }
  if (context.fullBudgetAlternatives) {
    return allocateFullBudgetAlternative(context);
  }
  if (/fixed booking options|Buy each option at most once|cannot be prorated/i.test(context.request.question)) {
    const fixed = allocateFixedOptions(context);
    if (fixed.choices.length > 0) return fixed;
  }
  const sequence = extractSequentialScopeIds(context);
  if (sequence) return allocateSequential(context, sequence);
  return allocateDefault(context);
}

function allocateDefault(context: CaseContext): AllocationResult {
  const budget = context.request.budget_usd;
  const eligible = context.candidates.filter((candidate) => isAllocatable(candidate) && thresholdPass(candidate, context));
  if (eligible.length === 0) {
    return {
      choices: [],
      unallocatedUsd: roundMoney(budget),
      mode: 'none',
      note: 'No candidate has settled primary evidence, a settled secondary pass, and positive capacity at the cutoff.',
    };
  }

  // One funded variant per placement is the safe default. The best candidate in
  // each scope is selected first, then the scopes are funded in efficiency order.
  const byScope = new Map<string, Candidate>();
  for (const candidate of eligible) {
    const current = byScope.get(candidate.scope.scope_id);
    if (!current || candidate.rankScore < current.rankScore) byScope.set(candidate.scope.scope_id, candidate);
  }
  const ranked = sortCandidates([...byScope.values()]);

  const choices: AllocationChoice[] = [];
  const scopeRemaining = new Map<string, number>();
  let remaining = roundMoney(budget);
  let sharedRemaining = context.sharedCap?.capUsd ?? null;
  for (const candidate of ranked) {
    if (remaining <= 0) break;
    const scopeCap = candidate.scope.max_spend_usd ?? budget;
    const scopeLeft = scopeRemaining.get(candidate.scope.scope_id) ?? scopeCap;
    const cap = baseCap(candidate, budget);
    let amount = Math.min(remaining, cap, scopeLeft);
    if (sharedCapApplies(context, candidate) && sharedRemaining !== null) amount = Math.min(amount, sharedRemaining);
    amount = roundMoney(Math.max(0, amount));
    if (amount <= 0) continue;
    choices.push({ candidate, amountUsd: amount });
    remaining = roundMoney(remaining - amount);
    scopeRemaining.set(candidate.scope.scope_id, roundMoney(scopeLeft - amount));
    if (sharedCapApplies(context, candidate) && sharedRemaining !== null) sharedRemaining = roundMoney(sharedRemaining - amount);
  }
  return {
    choices,
    unallocatedUsd: roundMoney(Math.max(0, remaining)),
    mode: choices.length > 0 ? 'default' : 'none',
    note:
      choices.length > 0
        ? 'Funded the best settled, limit-compliant variant in each placement up to its effective cap.'
        : 'No candidate could be funded within the available caps.',
  };
}

function allocateSequential(context: CaseContext, sequence: string[]): AllocationResult {
  const budget = context.request.budget_usd;
  const choices: AllocationChoice[] = [];
  const used = new Set<string>();
  const scopeRemaining = new Map<string, number>();
  let remaining = roundMoney(budget);
  let sharedRemaining = context.sharedCap?.capUsd ?? null;

  for (const scopeId of sequence) {
    if (remaining <= 0) break;
    const candidates = sortCandidates(
      context.candidates.filter(
        (candidate) =>
          candidate.scope.scope_id === scopeId &&
          !used.has(candidate.key) &&
          isAllocatable(candidate) &&
          thresholdPass(candidate, context),
      ),
    );
    if (candidates.length === 0) continue;
    const candidate = candidates[0]!;
    const scopeCap = candidate.scope.max_spend_usd ?? budget;
    const scopeLeft = scopeRemaining.get(scopeId) ?? scopeCap;
    const cap = baseCap(candidate, budget);
    let amount = Math.min(remaining, cap, scopeLeft);
    if (sharedCapApplies(context, candidate) && sharedRemaining !== null) amount = Math.min(amount, sharedRemaining);
    amount = roundMoney(Math.max(0, amount));
    if (amount <= 0) continue;
    choices.push({ candidate, amountUsd: amount });
    used.add(candidate.key);
    remaining = roundMoney(remaining - amount);
    scopeRemaining.set(scopeId, roundMoney(scopeLeft - amount));
    if (sharedCapApplies(context, candidate) && sharedRemaining !== null) sharedRemaining = roundMoney(sharedRemaining - amount);
  }

  return {
    choices,
    unallocatedUsd: roundMoney(Math.max(0, remaining)),
    mode: choices.length > 0 ? 'sequential' : 'none',
    note:
      choices.length > 0
        ? 'Followed the spending order named in the request and shared each placement cap across the named buys.'
        : 'The requested spending order had no fundable candidate at the cutoff.',
  };
}

function allocateFullBudgetAlternative(context: CaseContext): AllocationResult {  const budget = context.request.budget_usd;
  const incentive = context.request.incentive_cost_usd ?? 0;
  const eligible = context.candidates.filter((candidate) => isAllocatable(candidate) && thresholdPass(candidate, context));
  const alternatives: Array<{ candidate: Candidate; projected: ProjectedAllocation }> = [];
  for (const candidate of eligible) {
    if (candidate.contributionValue === null || candidate.qualifyingOutcomes === null || candidate.spendUsd <= 0) continue;
    const cap = baseCap(candidate, budget);
    if (cap < budget) continue;
    if (sharedCapApplies(context, candidate) && (context.sharedCap?.capUsd ?? 0) < budget) continue;
    const projectedOutcomes = Math.floor((budget * candidate.qualifyingOutcomes) / candidate.spendUsd);
    const contributionPerOutcome = candidate.contributionValue;
    const netValueUsd = roundMoney(projectedOutcomes * (contributionPerOutcome - incentive) - budget);
    if (projectedOutcomes <= 0 || netValueUsd <= 0) continue;
    alternatives.push({
      candidate,
      projected: {
        outcomes: projectedOutcomes,
        contributionPerOutcome,
        incentivePerOutcome: incentive,
        netValueUsd,
        reservationUsd: budget,
      },
    });
  }
  alternatives.sort((a, b) => b.projected.netValueUsd - a.projected.netValueUsd);
  const winner = alternatives[0];
  if (!winner) {
    return {
      choices: [],
      unallocatedUsd: roundMoney(budget),
      mode: 'none',
      note: 'Neither full-budget reservation has a positive projected net contribution at the cutoff.',
    };
  }
  return {
    choices: [{ candidate: winner.candidate, amountUsd: roundMoney(budget), projected: winner.projected }],
    unallocatedUsd: 0,
    mode: 'full_budget_alternative',
    note: 'Selected the full-budget reservation with the largest positive projected net contribution.',
  };
}

type ParsedOption = FixedOptionProjection;

function allocateFixedOptions(context: CaseContext): AllocationResult {
  const budget = context.request.budget_usd;
  const options = parseFixedOptions(context);
  if (options.length === 0) {
    return { choices: [], unallocatedUsd: roundMoney(budget), mode: 'none', note: 'The fixed booking options could not be read from the request.' };
  }
  const marketCap = parseMarketCap(context.request.question);
  const feasible: ParsedOption[] = [];
  for (let mask = 1; mask < 1 << options.length; mask += 1) {
    const subset = options.filter((_, index) => (mask & (1 << index)) !== 0);
    const legKeys = new Set<string>();
    let overlap = false;
    for (const option of subset) {
      for (const leg of option.legs) {
        const key = `${leg.adId}|${leg.scopeId}`;
        if (legKeys.has(key)) overlap = true;
        legKeys.add(key);
      }
    }
    if (overlap) continue;
    const spend = roundMoney(subset.reduce((sum, option) => sum + option.spendUsd, 0));
    if (spend > budget + 0.011) continue;
    const installs = subset.reduce((sum, option) => sum + option.installs, 0);
    const uninstalls = subset.reduce((sum, option) => sum + option.uninstalls, 0);
    const combined = percent(uninstalls, installs);
    if (combined === null || combined > context.request.secondary_limit_pct + 0.011) continue;
    if (marketCap !== null) {
      const perScope = new Map<string, { installs: number; uninstalls: number }>();
      for (const leg of subset.flatMap((option) => option.legs)) {
        const bucket = perScope.get(leg.scopeId) ?? { installs: 0, uninstalls: 0 };
        bucket.installs += leg.installs;
        bucket.uninstalls += leg.uninstalls;
        perScope.set(leg.scopeId, bucket);
      }
      if ([...perScope.values()].some((bucket) => (percent(bucket.uninstalls, bucket.installs) ?? 0) > marketCap + 0.011)) continue;
    }
    feasible.push({
      label: subset.map((option) => option.label).join(' + '),
      legs: subset.flatMap((option) => option.legs),
      outcomes: subset.reduce((sum, option) => sum + option.outcomes, 0),
      spendUsd: spend,
      installs,
      uninstalls,
      secondaryValue: combined,
    });
  }
  if (feasible.length === 0) {
    return {
      choices: [],
      unallocatedUsd: roundMoney(budget),
      mode: 'none',
      note: 'No fixed booking option fits the budget and both secondary limits.',
    };
  }
  feasible.sort((a, b) => {
    if (context.request.objective === 'cost_per_outcome') {
      const aRate = a.outcomes > 0 ? a.spendUsd / a.outcomes : Number.POSITIVE_INFINITY;
      const bRate = b.outcomes > 0 ? b.spendUsd / b.outcomes : Number.POSITIVE_INFINITY;
      return aRate - bRate || b.outcomes - a.outcomes || a.spendUsd - b.spendUsd;
    }
    return b.outcomes - a.outcomes || a.spendUsd - b.spendUsd;
  });
  const winner = feasible[0]!;
  const choices: AllocationChoice[] = [];
  for (const leg of winner.legs) {
    const candidate = context.candidates.find(
      (row) => row.ad.ad_id === leg.adId && row.scope.scope_id === leg.scopeId,
    );
    if (!candidate) continue;
    choices.push({ candidate, amountUsd: leg.amountUsd, fixedOption: winner });
  }
  if (choices.length === 0) {
    return { choices: [], unallocatedUsd: roundMoney(budget), mode: 'none', note: 'The selected booking option has no matching eligible delivery.' };
  }
  return {
    choices,
    unallocatedUsd: roundMoney(budget - winner.spendUsd),
    mode: 'fixed_options',
    note: `Booked the ${winner.label}: ${winner.outcomes} projected first fulfilled app orders for $${roundMoney(winner.spendUsd)} with ${winner.uninstalls} uninstalls from ${winner.installs} installs (${winner.secondaryValue}%), meeting the ${context.request.secondary_operator} ${context.request.secondary_limit_pct}% limit.`,
  };
}

function parseFixedOptions(context: CaseContext): ParsedOption[] {
  const question = context.request.question;
  const options: ParsedOption[] = [];
  const standalonePattern =
    /([A-Z][A-Za-z0-9 ’'-]{1,32}):\s*spend \$([\d,.]+) on (ad_\d+) in ([A-Za-z][A-Za-z .’'-]{1,40}?) for (\d+) qualifying orders from (\d+) installs with (\d+) expected uninstalls?\./g;
  for (const match of question.matchAll(standalonePattern)) {
    const label = match[1]!.trim();
    const amountUsd = Number(match[2]!.replace(/,/g, ''));
    const adId = match[3]!;
    const region = match[4]!.trim();
    const outcomes = Number(match[5]);
    const installs = Number(match[6]);
    const uninstalls = Number(match[7]);
    const scope = matchScopeByRegion(context, region);
    if (!scope) continue;
    if (!legFitsCaps(context, adId, scope.scope_id, amountUsd)) continue;
    options.push({
      label,
      legs: [{ adId, scopeId: scope.scope_id, amountUsd, outcomes, installs, uninstalls }],
      outcomes,
      spendUsd: amountUsd,
      installs,
      uninstalls,
      secondaryValue: percent(uninstalls, installs),
    });
  }

  const bundleSentence = question.match(/[^.]*bundle[^.]*\./i)?.[0] ?? '';
  if (/bundle/i.test(bundleSentence)) {
    const legs: FixedOptionLeg[] = [];
    const legPattern = /(?:spend\s+)?\$([\d,.]+) on (?:(?<region>[A-Za-z][A-Za-z .’'-]*?)\s+)?(?<ad>ad_\d+) for (?<outcomes>\d+)(?: qualifying orders)?/gi;
    for (const match of bundleSentence.matchAll(legPattern)) {
      const amountUsd = Number(match.groups!.amount?.replace(/,/g, '') ?? match[1]?.replace(/,/g, '') ?? '');
      const adId = match.groups!.ad ?? match[2]!;
      const outcomes = Number(match.groups!.outcomes ?? match[3]);
      const region = match.groups!.region?.trim() ?? '';
      const scope = region ? matchScopeByRegion(context, region) : null;
      const candidate = scope
        ? context.candidates.find((row) => row.ad.ad_id === adId && row.scope.scope_id === scope.scope_id)
        : context.candidates.find((row) => row.ad.ad_id === adId);
      if (!candidate) continue;
      legs.push({ adId, scopeId: candidate.scope.scope_id, amountUsd, outcomes, installs: 0, uninstalls: 0 });
    }
    if (legs.length >= 2) {
      const projections = [...question.matchAll(/(\d+)\s+(?:uninstalls?\s+)?from\s+(\d+)\s+([A-Za-z][A-Za-z .’'-]*?)\s+installs/gi)].map(
        (match) => ({ uninstalls: Number(match[1]), installs: Number(match[2]), region: match[3]!.trim().toLowerCase() }),
      );
      for (const leg of legs) {
        const scope = context.scopes.find((row) => row.scope_id === leg.scopeId);
        const region = (scope?.region ?? '').toLowerCase();
        const projection =
          projections.find((row) => row.region === region) ??
          projections.find((row) => row.region.includes(region) || region.includes(row.region));
        if (projection) {
          leg.uninstalls = projection.uninstalls;
          leg.installs = projection.installs;
        }
      }
      const capOk = legs.every((leg) => legFitsCaps(context, leg.adId, leg.scopeId, leg.amountUsd));
      if (capOk && legs.every((leg) => leg.installs > 0)) {
        options.push({
          label: bundleSentence.match(/([A-Za-z][A-Za-z -]*bundle)\s*:/i)?.[1]?.toLowerCase() ?? 'bundle',
          legs,
          outcomes: legs.reduce((sum, leg) => sum + leg.outcomes, 0),
          spendUsd: roundMoney(legs.reduce((sum, leg) => sum + leg.amountUsd, 0)),
          installs: legs.reduce((sum, leg) => sum + leg.installs, 0),
          uninstalls: legs.reduce((sum, leg) => sum + leg.uninstalls, 0),
          secondaryValue: percent(
            legs.reduce((sum, leg) => sum + leg.uninstalls, 0),
            legs.reduce((sum, leg) => sum + leg.installs, 0),
          ),
        });
      }
    }
  }
  return options;
}

function legFitsCaps(context: CaseContext, adId: string, scopeId: string, amountUsd: number): boolean {
  const scope = context.scopes.find((row) => row.scope_id === scopeId);
  if (!scope || scope.eligible !== 1) return false;
  const candidate = context.candidates.find((row) => row.ad.ad_id === adId && row.scope.scope_id === scopeId);
  if (!candidate) return false;
  if (scope.max_spend_usd !== null && amountUsd > scope.max_spend_usd + 0.011) return false;
  if (candidate.adLimitCapUsd !== null && amountUsd > candidate.adLimitCapUsd + 0.011) return false;
  return true;
}

function matchScopeByRegion(context: CaseContext, region: string): CaseScopeRow | null {
  const needle = region.trim().toLowerCase();
  return (
    context.scopes.find((scope) => (scope.region ?? '').toLowerCase() === needle) ??
    context.scopes.find((scope) => (scope.region ?? '').toLowerCase().includes(needle)) ??
    null
  );
}

function parseMarketCap(question: string): number | null {
  const match = question.match(/(\d+(?:\.\d+)?)%\s+uninstall cap in every funded market/i);
  return match ? Number(match[1]) : null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
