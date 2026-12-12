import type {
  AbTestRow,
  AdLimitRow,
  AdRow,
  CampaignBrief,
  CaseScopeRow,
  DeliveryRow,
  OutcomeReportRow,
  RequestRow,
  SecondaryReportRow,
  VideoSegmentRow,
} from './schemas.js';

export type SnapshotStatus = 'confirmed' | 'pending' | 'unavailable' | 'partial_window';

export type OutcomeSnapshot = {
  status: SnapshotStatus;
  count: number | null;
  reportId: string | null;
  reportedOn: string | null;
  settlesOn: string | null;
  measurementDefinition: string | null;
};

export type SecondarySnapshot = {
  status: SnapshotStatus;
  value: number | null;
  numerator: number | null;
  denominator: number | null;
  reportId: string | null;
  reportedOn: string | null;
  settlesOn: string | null;
  windowDays: number | null;
  meetsLimit: boolean | null;
};

export type Candidate = {
  key: string;
  ad: AdRow;
  scope: CaseScopeRow;
  deliveries: DeliveryRow[];
  spendUsd: number;
  impressions: number;
  clicks: number;
  interactions: number | null;
  videoStarts: number | null;
  outcome: OutcomeSnapshot;
  secondary: SecondarySnapshot;
  primaryName: RequestRow['objective'];
  primaryValue: number | null;
  primaryUnit: 'USD' | 'count';
  primaryStatus: SnapshotStatus | 'projected';
  qualifyingOutcomes: number | null;
  contributionValue: number | null;
  netValue: number | null;
  netPerDollar: number | null;
  scopeCapUsd: number | null;
  adLimit: AdLimitRow | null;
  adLimitCapUsd: number | null;
  effectiveCapUsd: number | null;
  rankScore: number;
  evidenceReportIds: string[];
  evidenceDeliveryIds: string[];
  evidenceAdLimitIds: string[];
};

export type CaseContext = {
  request: RequestRow;
  brief: CampaignBrief | null;
  scopes: CaseScopeRow[];
  eligibleScopes: CaseScopeRow[];
  ineligibleScopes: CaseScopeRow[];
  candidates: Candidate[];
  tests: AbTestRow[];
  relevantAds: AdRow[];
  videoSegments: VideoSegmentRow[];
  contributionByAd: Map<string, number>;
  thresholdOutcomes: number | null;
  fullBudgetAlternatives: boolean;
  sharedCap: SharedCapConstraint | null;
};

export type SharedCapConstraint = {
  adIds: string[];
  capUsd: number;
  scopeIds: string[];
  evidenceText: string;
};
