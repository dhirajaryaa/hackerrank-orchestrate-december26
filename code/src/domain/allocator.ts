import type { Candidate, CaseContext } from './model.js';
import { candidateLimit, isAllocatable, roundMoney } from './metrics.js';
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

function allocateFullBudgetAlternative(context: CaseContext): AllocationResult {
  const budget = context.request.budget_usd;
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
