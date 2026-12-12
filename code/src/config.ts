import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { z } from 'zod';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

// Load the repository-level .env first, then a code-local .env if present.
for (const envPath of [path.join(REPO_ROOT, '.env'), path.join(REPO_ROOT, 'code', '.env')]) {
  if (fs.existsSync(envPath)) dotenv.config({ path: envPath, override: false, quiet: true });
}

const booleanish = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') return value;
    return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
  });

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().min(1).default('gemini-2.5-flash'),
  GEMINI_BASE_URL: z.string().url().default('https://generativelanguage.googleapis.com/v1beta'),
  GEMINI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.2),
  GEMINI_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(2048),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),
  GEMINI_MAX_RETRIES: z.coerce.number().int().min(0).default(3),
  GEMINI_RPM: z.coerce.number().int().positive().default(15),
  GEMINI_CONCURRENCY: z.coerce.number().int().min(1).default(4),
  DATASET_DIR: z.string().default('dataset'),
  OUTPUT_CSV: z.string().default('output.csv'),
  RUN_ARTIFACTS_DIR: z.string().default('.run'),
  OFFLINE_MODE: booleanish.default(false),
  GEMINI_CASE_LIMIT: z.coerce.number().int().min(0).default(0),
  GEMINI_CACHE_DIR: z.string().default('.cache/gemini'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export type AppConfig = {
  repoRoot: string;
  datasetDir: string;
  outputCsv: string;
  artifactsDir: string;
  gemini: {
    apiKey: string;
    model: string;
    baseUrl: string;
    temperature: number;
    maxOutputTokens: number;
    timeoutMs: number;
    maxRetries: number;
    rpm: number;
    concurrency: number;
    caseLimit: number;
    cacheDir: string;
    offline: boolean;
  };
  logLevel: 'debug' | 'info' | 'warn' | 'error';
};

function resolveFromRoot(value: string): string {
  return path.isAbsolute(value) ? value : path.resolve(REPO_ROOT, value);
}

export function loadConfig(overrides: { offline?: boolean; caseLimit?: number; outputCsv?: string } = {}): AppConfig {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  const env = parsed.data;
  return {
    repoRoot: REPO_ROOT,
    datasetDir: resolveFromRoot(env.DATASET_DIR),
    outputCsv: resolveFromRoot(overrides.outputCsv ?? env.OUTPUT_CSV),
    artifactsDir: resolveFromRoot(env.RUN_ARTIFACTS_DIR),
    gemini: {
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
      baseUrl: env.GEMINI_BASE_URL,
      temperature: env.GEMINI_TEMPERATURE,
      maxOutputTokens: env.GEMINI_MAX_OUTPUT_TOKENS,
      timeoutMs: env.GEMINI_TIMEOUT_MS,
      maxRetries: env.GEMINI_MAX_RETRIES,
      rpm: env.GEMINI_RPM,
      concurrency: env.GEMINI_CONCURRENCY,
      caseLimit: overrides.caseLimit ?? env.GEMINI_CASE_LIMIT,
      cacheDir: resolveFromRoot(env.GEMINI_CACHE_DIR),
      offline: overrides.offline ?? env.OFFLINE_MODE,
    },
    logLevel: env.LOG_LEVEL,
  };
}

export function logger(level: AppConfig['logLevel']) {
  const order = { debug: 10, info: 20, warn: 30, error: 40 } as const;
  const min = order[level];
  const emit = (kind: keyof typeof order, message: string, extra?: unknown) => {
    if (order[kind] < min) return;
    const line = `[${new Date().toISOString()}] ${kind.toUpperCase()} ${message}`;
    if (extra === undefined) console.error(line);
    else console.error(line, extra);
  };
  return {
    debug: (message: string, extra?: unknown) => emit('debug', message, extra),
    info: (message: string, extra?: unknown) => emit('info', message, extra),
    warn: (message: string, extra?: unknown) => emit('warn', message, extra),
    error: (message: string, extra?: unknown) => emit('error', message, extra),
  };
}

export { REPO_ROOT };
