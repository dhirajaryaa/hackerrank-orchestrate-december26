import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const optionalNumber = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? null : value),
  z.coerce.number().nullable(),
);
const optionalText = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? null : value),
  z.string().nullable(),
);

export const ObjectiveSchema = z.enum(['cost_per_outcome', 'net_value', 'max_confirmed_outcomes']);
export type Objective = z.infer<typeof ObjectiveSchema>;

export const RequestSchema = z.object({
  case_id: z.string().min(1),
  campaign_id: z.string().min(1),
  question: z.string().min(1),
  as_of: isoDate,
  decision_deadline: optionalText,
  budget_usd: z.coerce.number().nonnegative(),
  objective: ObjectiveSchema,
  success_event: z.string().min(1),
  outcome_value_usd: optionalNumber,
  incentive_cost_usd: optionalNumber,
  secondary_metric: z.string().min(1),
  secondary_operator: z.enum(['<=', '>=']),
  secondary_limit_pct: z.coerce.number(),
});
export type RequestRow = z.infer<typeof RequestSchema>;

export const CampaignBriefSchema = z.object({
  campaignId: z.string().min(1),
  title: z.string(),
  about: z.string(),
  primaryMetric: z.string(),
  qualifyingOutcome: z.string(),
  totalBudgetUsd: z.number().nullable(),
  testingAllowanceUsd: z.number().nullable(),
  decisionDeadline: z.string(),
  sourcePath: z.string(),
  raw: z.string().optional(),
});
export type CampaignBrief = z.infer<typeof CampaignBriefSchema>;

export const CaseScopeSchema = z.object({
  scope_id: z.string().min(1),
  case_id: z.string().nullable(),
  country: z.string(),
  region: z.string().nullable(),
  audience: z.string(),
  platform: z.string(),
  channel: z.string(),
  device: z.string().nullable(),
  os: z.string().nullable(),
  language: z.string().nullable(),
  age_band: z.string().nullable(),
  eligible: z.union([z.literal(0), z.literal(1)]).nullable(),
  max_spend_usd: z.number().nullable(),
});
export type CaseScopeRow = z.infer<typeof CaseScopeSchema>;

export const DeliverySchema = z.object({
  delivery_id: z.string().min(1),
  scope_id: z.string().min(1),
  delivery_date: isoDate,
  impressions: z.number().int().nonnegative(),
  clicks: z.number().int().nonnegative(),
  interactions: z.number().int().nonnegative().nullable(),
  video_starts: z.number().int().nonnegative().nullable(),
  spend_usd: z.number().nonnegative(),
  ad_id: z.string().min(1),
});
export type DeliveryRow = z.infer<typeof DeliverySchema>;

export const OutcomeReportSchema = z.object({
  report_id: z.string().min(1),
  delivery_id: z.string().min(1),
  event: z.string().min(1),
  stage: z.enum(['funnel', 'outcome']),
  count: z.number().int().nonnegative().nullable(),
  reported_on: isoDate,
  settles_on: isoDate.nullable(),
  measurement_definition: z.string().nullable(),
});
export type OutcomeReportRow = z.infer<typeof OutcomeReportSchema>;

export const SecondaryReportSchema = z.object({
  report_id: z.string().min(1),
  delivery_id: z.string().min(1),
  metric: z.string().min(1),
  numerator: z.number().int().nonnegative().nullable(),
  denominator: z.number().int().nonnegative().nullable(),
  window_days: z.number().int().nonnegative(),
  reported_on: isoDate,
  settles_on: isoDate.nullable(),
});
export type SecondaryReportRow = z.infer<typeof SecondaryReportSchema>;

export const AdLimitSchema = z.object({
  limit_id: z.string().min(1),
  scope_id: z.string().min(1),
  ad_id: z.string().min(1),
  max_spend_usd: z.number().nullable(),
  remaining_capacity: z.number().int().nonnegative().nullable(),
  effective_on: isoDate,
  reported_on: isoDate,
  reason: z.string(),
});
export type AdLimitRow = z.infer<typeof AdLimitSchema>;

export const AdSchema = z.object({
  ad_id: z.string().min(1),
  campaign_id: z.string().min(1),
  ad_copy: z.string().nullable(),
  cta: z.string().nullable(),
  media_path: z.string(),
  ad_source: z.enum(['campaign', 'peer']),
  brand: z.string(),
});
export type AdRow = z.infer<typeof AdSchema>;

export const AbTestSchema = z.object({
  comparison_id: z.string().min(1),
  arm_id: z.string().min(1),
  delivery_id: z.string().min(1),
  assignment_method: z.string().min(1),
  changed_element: z.string().min(1),
  held_fixed: z.string().min(1),
  reported_on: isoDate,
});
export type AbTestRow = z.infer<typeof AbTestSchema>;

export const VideoSegmentSchema = z.object({
  segment_report_id: z.string().min(1),
  delivery_id: z.string().min(1),
  segment_start_ms: z.number().int().nonnegative(),
  segment_end_ms: z.number().int().positive(),
  playbacks_at_start: z.number().int().nonnegative(),
  playbacks_at_end: z.number().int().nonnegative(),
  cta_clicks: z.number().int().nonnegative().nullable(),
  reported_on: isoDate,
});
export type VideoSegmentRow = z.infer<typeof VideoSegmentSchema>;

export const ScopeRefSchema = z.object({ scope_id: z.string().min(1) });
export type ScopeRef = z.infer<typeof ScopeRefSchema>;

export const AllocationSchema = z.object({
  ad_variant_id: z.string().min(1),
  scope: ScopeRefSchema,
  allocation_usd: z.number().nonnegative(),
});
export type Allocation = z.infer<typeof AllocationSchema>;

export const MetricValueSchema = z.object({
  name: z.string().min(1),
  value: z.number().nullable(),
  unit: z.string().min(1),
  status: z.enum(['confirmed', 'pending', 'unavailable', 'partial_window', 'projected']),
});
export type MetricValue = z.infer<typeof MetricValueSchema>;

export const SecondaryMetricSchema = MetricValueSchema.extend({
  operator: z.enum(['<=', '>=']),
  limit: z.number(),
  meets_limit: z.boolean().nullable(),
  numerator: z.number().int().nullable().optional(),
  denominator: z.number().int().nullable().optional(),
});
export type SecondaryMetric = z.infer<typeof SecondaryMetricSchema>;

export const DecisionMetricSchema = z.object({
  ad_variant_id: z.string().min(1),
  scope: ScopeRefSchema,
  primary: MetricValueSchema,
  secondary: SecondaryMetricSchema,
  spend_usd: z.number().nonnegative().optional(),
  qualifying_outcomes: z.number().int().nonnegative().optional(),
});
export type DecisionMetric = z.infer<typeof DecisionMetricSchema>;

export const CreativeRecommendationSchema = z.object({
  ad_variant_id: z.string().nullable(),
  element: z.string().min(1),
  proposed_change: z.string().min(1),
  reference: z.string().optional(),
  reason: z.string().optional(),
  source_id: z.string().optional(),
});
export type CreativeRecommendation = z.infer<typeof CreativeRecommendationSchema>;

export const ComparisonSchema = z.object({
  status: z.enum(['analyzed', 'proposed']),
  comparison_id: z.string().nullable(),
  arms: z.array(z.string()),
  varied: z.array(z.string()),
  held_fixed: z.array(z.string()),
  finding: z.string().optional(),
  decision_rule: z.string().optional(),
  estimated_cost_usd: z.number().nonnegative().optional(),
  available_for_test_usd: z.number().nonnegative().optional(),
  fits_budget: z.boolean().optional(),
  fits_deadline: z.boolean().optional(),
  sample_size: z.string().optional(),
  timing: z.string().optional(),
});
export type Comparison = z.infer<typeof ComparisonSchema>;

export const EvidenceRefSchema = z.object({
  source_id: z.string().min(1),
  detail: z.string().min(1),
});
export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;

export const PlanSchema = z.object({
  case_id: z.string().min(1),
  allocations: z.array(AllocationSchema),
  unallocated_budget_usd: z.number().nonnegative(),
  decision_metrics: z.array(DecisionMetricSchema),
  creative_recommendations: z.array(CreativeRecommendationSchema),
  comparisons: z.array(ComparisonSchema),
  evidence_refs: z.array(EvidenceRefSchema),
  rationale: z.string().min(1),
});
export type Plan = z.infer<typeof PlanSchema>;

export const OutputRowSchema = z.object({
  case_id: z.string().min(1),
  allocations_json: z.string(),
  unallocated_budget_usd: z.string(),
  decision_metrics_json: z.string(),
  creative_recommendations_json: z.string(),
  comparisons_json: z.string(),
  evidence_refs_json: z.string(),
  rationale: z.string(),
});
export type OutputRow = z.infer<typeof OutputRowSchema>;

export const AiNarrativeSchema = z.object({
  rationale: z.string().min(1).max(1200),
  creative_recommendations: z
    .array(
      z.object({
        ad_variant_id: z.string().nullable(),
        element: z.string().min(1).max(160),
        proposed_change: z.string().min(1).max(500),
        reference: z.string().max(240).optional(),
        reason: z.string().min(1).max(500).optional(),
        source_id: z.string().max(120).optional(),
      }),
    )
    .max(3),
  comparisons: z
    .array(
      z.object({
        status: z.enum(['analyzed', 'proposed']),
        comparison_id: z.string().nullable(),
        arms: z.array(z.string().max(240)).min(1).max(4),
        varied: z.array(z.string().max(240)).min(1).max(6),
        held_fixed: z.array(z.string().max(240)).min(1).max(8),
        finding: z.string().max(1000).optional(),
        decision_rule: z.string().max(1000).optional(),
        estimated_cost_usd: z.number().nonnegative().optional(),
        available_for_test_usd: z.number().nonnegative().optional(),
        fits_budget: z.boolean().optional(),
        fits_deadline: z.boolean().optional(),
      }),
    )
    .max(3),
});
export type AiNarrative = z.infer<typeof AiNarrativeSchema>;
