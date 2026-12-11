const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

// Load root .env in non-test environments so local .env overrides (like ALLOW_PRIVATE_TARGETS=true)
// never leak into Jest test runs.
if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
}

const booleanFromEnv = z
  .union([z.boolean(), z.string()])
  .transform((val) => {
    if (typeof val === 'boolean') return val;
    return val.toLowerCase() === 'true';
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: booleanFromEnv.default(false),
  MONITOR_INTERVAL_MS: z.coerce.number().int().positive().default(60000),
  MONITOR_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  ALLOW_PRIVATE_TARGETS: booleanFromEnv.default(false),
  SLA_TIME_SCALE: z.coerce.number().positive().default(1),
  SLA_JOB_INTERVAL_MS: z.coerce.number().int().positive().default(30000),
  SEED_ADMIN_EMAIL: z.string().email().default('admin@opspilot.local'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('ChangeMe123!'),
  SEED_ADMIN_NAME: z.string().min(2).default('OpsPilot Admin')
});

function buildEnv() {
  const isTest = process.env.NODE_ENV === 'test';
  const raw = {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV || 'development',
    MONGODB_URI:
      process.env.MONGODB_URI ||
      (isTest ? 'mongodb://127.0.0.1:27017/opspilot-test' : undefined),
    JWT_SECRET:
      process.env.JWT_SECRET ||
      (isTest ? 'test-only-jwt-secret-key-at-least-32-chars' : undefined)
  };

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  return parsed.data;
}

const env = buildEnv();

module.exports = { env, buildEnv };
