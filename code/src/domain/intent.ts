import type { CaseScopeRow, RequestRow } from './schemas.js';
import type { CaseContext } from './model.js';

function aliasesFor(scope: CaseScopeRow): string[] {
  const region = (scope.region ?? '').trim();
  if (!region) return [];
  const aliases = new Set<string>([region]);
  if (region.startsWith('Greater ')) aliases.add(region.slice('Greater '.length));
  if (region.endsWith(' City')) aliases.add(region.slice(0, -' City'.length));
  if (region.includes('–')) {
    for (const part of region.split('–')) {
      if (part.trim().length >= 4) aliases.add(part.trim());
    }
  }
  if (region.includes('-')) {
    for (const part of region.split('-')) {
      if (part.trim().length >= 4) aliases.add(part.trim());
    }
  }
  return [...aliases].sort((a, b) => b.length - a.length);
}

export function extractSequentialScopeIds(context: CaseContext): string[] | null {
  const question = context.request.question;
  if (!/\border\b|\bspending order\b/i.test(question)) return null;
  const patterns = [
    /order in which you would place\s+([^.!?]+)/i,
    /spending order that\s+([^.!?]+)/i,
    /show a spending order[^.!?]*?that\s+([^.!?]+)/i,
    /place\s+([^.!?]*?(?:first|then)[^.!?]*)/i,
  ];
  let clause: string | null = null;
  for (const pattern of patterns) {
    const match = question.match(pattern);
    if (match?.[1]) {
      clause = match[1];
      break;
    }
  }
  if (!clause) return null;

  const matches: Array<{ index: number; length: number; scopeId: string }> = [];
  const lowered = clause.toLowerCase();
  for (const scope of context.eligibleScopes) {
    for (const alias of aliasesFor(scope)) {
      const needle = alias.toLowerCase();
      let from = 0;
      while (from < lowered.length) {
        const index = lowered.indexOf(needle, from);
        if (index < 0) break;
        const before = index === 0 ? ' ' : lowered[index - 1]!;
        const after = index + needle.length >= lowered.length ? ' ' : lowered[index + needle.length]!;
        if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) {
          matches.push({ index, length: needle.length, scopeId: scope.scope_id });
        }
        from = index + needle.length;
      }
    }
  }
  // Keep the longest alias at each start, then order by mention position.
  const byIndex = new Map<number, { index: number; length: number; scopeId: string }>();
  for (const match of matches.sort((a, b) => b.length - a.length)) {
    if (!byIndex.has(match.index)) byIndex.set(match.index, match);
  }
  const ordered = [...byIndex.values()].sort((a, b) => a.index - b.index);
  if (ordered.length < 2) return null;
  return ordered.map((match) => match.scopeId);
}

export function detectRequestIntent(request: RequestRow): {
  asksForCreative: boolean;
  asksForCompletedComparison: boolean;
  asksForProposedTest: boolean;
  asksForPeerBenchmark: boolean;
  asksForTestCost: boolean;
  asksForTestTiming: boolean;
  asksForPlacementReview: boolean;
  asksForCreativeRevision: boolean;
} {
  const q = request.question;
  const asksForCreative =
    /\b(creative|copy|opening|image|video|headline|subhead|cta|call to action|sentence|wording|message|scene|timestamp|keep visible|revise|edit|variant)\b/i.test(q);
  const asksForCompletedComparison =
    /A\/B|comparison|completed|readout|experiment|assigned-arm|both arms|two delivery blocks|pilot audit|test supports|what did the .* establish/i.test(q);
  const asksForProposedTest =
    /propose|test next|follow-up|follow up|design a (?:test|comparison)|recommend a (?:test|comparison)|draft .*test|would you test|what should happen to the test|test the second variant|a\/b test/i.test(q);
  const asksForPeerBenchmark = /peer|benchmark|reference extract|competitor|similar compan|Meesho|Best Buy|Google Pixel|Square|Lindt|Anker soundcore|Gong cha/i.test(q);
  const asksForTestCost = /media per arm|per arm|setup fee|one-time|estimated cost|available_for_test|shortfall|minimum/i.test(q);
  const asksForTestTiming = /deadline|report by|settle by|review date|before the next|in time|timing/i.test(q);
  const asksForPlacementReview = /placement review|keep visible|shipped creative|approved context|current handoff|inventory requirement/i.test(q);
  const asksForCreativeRevision = /disappointing launch|revise the next creative|what can we commit now/i.test(q);
  return {
    asksForCreative,
    asksForCompletedComparison,
    asksForProposedTest,
    asksForPeerBenchmark,
    asksForTestCost,
    asksForTestTiming,
    asksForPlacementReview,
    asksForCreativeRevision,
  };
}
