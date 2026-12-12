import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { parse as parseCsv } from 'csv-parse/sync';
import {
  AbTestSchema,
  AdLimitSchema,
  AdSchema,
  CampaignBriefSchema,
  CaseScopeSchema,
  DeliverySchema,
  OutcomeReportSchema,
  RequestSchema,
  SecondaryReportSchema,
  VideoSegmentSchema,
  type AbTestRow,
  type AdLimitRow,
  type AdRow,
  type CampaignBrief,
  type CaseScopeRow,
  type DeliveryRow,
  type OutcomeReportRow,
  type RequestRow,
  type SecondaryReportRow,
  type VideoSegmentRow,
} from '../domain/schemas.js';

export type Dataset = {
  requests: RequestRow[];
  requestsByCase: Map<string, RequestRow>;
  sampleRequests: RequestRow[];
  sampleOutputs: SampleOutputRow[];
  briefsByCampaign: Map<string, CampaignBrief>;
  briefs: CampaignBrief[];
  scopesByCase: Map<string, CaseScopeRow[]>;
  scopesById: Map<string, CaseScopeRow>;
  peerScopes: CaseScopeRow[];
  deliveriesByScope: Map<string, DeliveryRow[]>;
  deliveriesById: Map<string, DeliveryRow>;
  deliveriesByAd: Map<string, DeliveryRow[]>;
  outcomesByDelivery: Map<string, OutcomeReportRow[]>;
  secondaryByDelivery: Map<string, SecondaryReportRow[]>;
  limitsByScopeAd: Map<string, AdLimitRow[]>;
  adsById: Map<string, AdRow>;
  adsByCampaign: Map<string, AdRow[]>;
  testsByComparison: Map<string, AbTestRow[]>;
  testsByDelivery: Map<string, AbTestRow[]>;
  testsByScope: Map<string, AbTestRow[]>;
  videoSegmentsByDelivery: Map<string, VideoSegmentRow[]>;
  allCampaignIds: Set<string>;
};

export type SampleOutputRow = {
  case_id: string;
  allocations_json: string;
  unallocated_budget_usd: string;
  decision_metrics_json: string;
  creative_recommendations_json: string;
  comparisons_json: string;
  evidence_refs_json: string;
  rationale: string;
};

function parseWithSchema<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { message: string } } }, row: unknown, label: string): T {
  const result = schema.safeParse(row);
  if (!result.success) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

function readCsvRecords(filePath: string): Record<string, string>[] {
  const raw = fs.readFileSync(filePath, 'utf8');
  return parseCsv(raw, {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    relax_column_count: true,
    trim: false,
  }) as Record<string, string>[];
}

export function loadRequests(filePath: string): RequestRow[] {
  return readCsvRecords(filePath).map((row, index) =>
    parseWithSchema(RequestSchema, row, `request row ${index + 2} in ${path.basename(filePath)}`),
  );
}

export function loadSampleOutputs(filePath: string): SampleOutputRow[] {
  return readCsvRecords(filePath) as unknown as SampleOutputRow[];
}

function readBrief(filePath: string): CampaignBrief {
  const text = fs.readFileSync(filePath, 'utf8');
  const campaignId = text.match(/\*\*Campaign ID\*\*\s+`([^`]+)`/)?.[1] ?? '';
  const title = text.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? path.basename(filePath, '.md');
  const about = text.match(/## What the campaign is about\s+([\s\S]*?)\n## Success criteria/)?.[1]?.trim() ?? '';
  const primaryMetric = text.match(/- \*\*Primary metric\*\*\s+(.+)/)?.[1]?.trim() ?? '';
  const qualifyingOutcome = text.match(/- \*\*Qualifying outcome\*\*\s+(.+)/)?.[1]?.trim() ?? '';
  const totalBudgetUsd = numberFromMatch(text.match(/\*\*Total budget\*\*\s+USD\s+([\d,]+)/)?.[1]);
  const testingAllowanceUsd = numberFromMatch(text.match(/\*\*Testing allowance\*\*\s+Up to USD\s+([\d,]+)/)?.[1]);
  const decisionDeadline = text.match(/- \*\*Decision deadline\*\*\s+(.+)/)?.[1]?.trim() ?? '';
  const raw = text;
  return CampaignBriefSchema.parse({
    campaignId,
    title,
    about,
    primaryMetric,
    qualifyingOutcome,
    totalBudgetUsd,
    testingAllowanceUsd,
    decisionDeadline,
    sourcePath: filePath,
    raw,
  });
}

function numberFromMatch(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function loadBriefs(datasetDir: string): CampaignBrief[] {
  const dir = path.join(datasetDir, 'campaign_briefs');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => readBrief(path.join(dir, name)));
}

type DbTable<T> = {
  rows: T[];
};

function readTable<T>(
  db: Database.Database,
  table: string,
  schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { message: string } } },
): T[] {
  const statement = db.prepare(`SELECT * FROM ${table}`);
  const rows = statement.all() as unknown[];
  return rows.map((row, index) => parseWithSchema(schema, row, `${table} row ${index + 1}`));
}

function openReadOnly(filePath: string): Database.Database {
  return new Database(filePath, { readonly: true, fileMustExist: true });
}

export function loadDataset(datasetDir: string): Dataset {
  const requests = loadRequests(path.join(datasetDir, 'marketing_requests.csv'));
  const sampleRequests = loadRequests(path.join(datasetDir, 'sample_marketing_requests.csv'));
  const sampleOutputs = loadSampleOutputs(path.join(datasetDir, 'sample_output.csv'));
  const briefs = loadBriefs(datasetDir);
  const briefsByCampaign = new Map(briefs.map((brief) => [brief.campaignId, brief]));

  const caseDb = openReadOnly(path.join(datasetDir, 'case_scopes.sqlite'));
  const deliveryDb = openReadOnly(path.join(datasetDir, 'delivery_report.sqlite'));
  const outcomeDb = openReadOnly(path.join(datasetDir, 'outcome_reports.sqlite'));
  const secondaryDb = openReadOnly(path.join(datasetDir, 'secondary_reports.sqlite'));
  const limitDb = openReadOnly(path.join(datasetDir, 'ad_limits.sqlite'));
  const adsDb = openReadOnly(path.join(datasetDir, 'ads.sqlite'));
  const abDb = openReadOnly(path.join(datasetDir, 'ab_tests.sqlite'));
  const videoDb = openReadOnly(path.join(datasetDir, 'video_segment_metrics.sqlite'));

  try {
    const scopes = readTable(caseDb, 'case_scopes', CaseScopeSchema);
    const deliveries = readTable(deliveryDb, 'delivery_report', DeliverySchema);
    const outcomes = readTable(outcomeDb, 'outcome_reports', OutcomeReportSchema);
    const secondary = readTable(secondaryDb, 'secondary_reports', SecondaryReportSchema);
    const limits = readTable(limitDb, 'ad_limits', AdLimitSchema);
    const ads = readTable(adsDb, 'ads', AdSchema);
    const tests = readTable(abDb, 'ab_tests', AbTestSchema);
    const videoSegments = readTable(videoDb, 'video_segment_metrics', VideoSegmentSchema);

    const scopesByCase = new Map<string, CaseScopeRow[]>();
    const scopesById = new Map<string, CaseScopeRow>();
    const peerScopes: CaseScopeRow[] = [];
    for (const scope of scopes) {
      scopesById.set(scope.scope_id, scope);
      if (scope.case_id) {
        const existing = scopesByCase.get(scope.case_id) ?? [];
        existing.push(scope);
        scopesByCase.set(scope.case_id, existing);
      } else {
        peerScopes.push(scope);
      }
    }
    for (const rows of scopesByCase.values()) rows.sort((a, b) => a.scope_id.localeCompare(b.scope_id));

    const deliveriesByScope = new Map<string, DeliveryRow[]>();
    const deliveriesById = new Map<string, DeliveryRow>();
    for (const delivery of deliveries) {
      deliveriesById.set(delivery.delivery_id, delivery);
      const existing = deliveriesByScope.get(delivery.scope_id) ?? [];
      existing.push(delivery);
      deliveriesByScope.set(delivery.scope_id, existing);
    }
    const deliveriesByAd = groupBy(deliveries, (row) => row.ad_id);
    for (const rows of deliveriesByScope.values()) rows.sort((a, b) => a.delivery_date.localeCompare(b.delivery_date) || a.delivery_id.localeCompare(b.delivery_id));

    const outcomesByDelivery = groupBy(outcomes, (row) => row.delivery_id);
    const secondaryByDelivery = groupBy(secondary, (row) => row.delivery_id);
    const limitsByScopeAd = groupBy(limits, (row) => `${row.scope_id}|${row.ad_id}`);
    const testsByComparison = groupBy(tests, (row) => row.comparison_id);
    const testsByDelivery = groupBy(tests, (row) => row.delivery_id);
    const testsByScope = new Map<string, AbTestRow[]>();
    for (const test of tests) {
      const delivery = deliveriesById.get(test.delivery_id);
      if (!delivery) continue;
      const existing = testsByScope.get(delivery.scope_id) ?? [];
      existing.push(test);
      testsByScope.set(delivery.scope_id, existing);
    }
    const videoSegmentsByDelivery = groupBy(videoSegments, (row) => row.delivery_id);
    const adsById = new Map(ads.map((ad) => [ad.ad_id, ad]));
    const adsByCampaign = groupBy(ads, (ad) => ad.campaign_id);
    const allCampaignIds = new Set([...requests, ...sampleRequests].map((row) => row.campaign_id));

    return {
      requests,
      requestsByCase: new Map(requests.map((row) => [row.case_id, row])),
      sampleRequests,
      sampleOutputs,
      briefsByCampaign,
      briefs,
      scopesByCase,
      scopesById,
      peerScopes,
      deliveriesByScope,
      deliveriesById,
      deliveriesByAd,
      outcomesByDelivery,
      secondaryByDelivery,
      limitsByScopeAd,
      adsById,
      adsByCampaign,
      testsByComparison,
      testsByDelivery,
      testsByScope,
      videoSegmentsByDelivery,
      allCampaignIds,
    };
  } finally {
    for (const db of [caseDb, deliveryDb, outcomeDb, secondaryDb, limitDb, adsDb, abDb, videoDb]) db.close();
  }
}

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    const existing = map.get(k) ?? [];
    existing.push(row);
    map.set(k, existing);
  }
  return map;
}
