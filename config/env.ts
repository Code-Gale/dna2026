import { z } from 'zod'

const emptyToUndefined = (value: unknown) => {
  if (value === undefined || value === null) return undefined
  if (typeof value === 'string' && value.trim() === '') return undefined
  return value
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  AUTH_URL: z.string().url().optional(),
  ADMIN_BOOTSTRAP_SECRET: z.preprocess(emptyToUndefined, z.string().min(16).optional()),
  GMAIL_USER: z.preprocess(emptyToUndefined, z.string().email().optional()),
  GMAIL_APP_PASSWORD: z.preprocess(emptyToUndefined, z.string().min(8).optional()),
  EMAIL_FROM_NAME: z.string().default('LP38AR Dinner & Awards Night 2026'),
  S3_ENDPOINT: z.preprocess(emptyToUndefined, z.string().url().optional()),
  S3_REGION: z.string().default('auto'),
  S3_BUCKET: z.preprocess(emptyToUndefined, z.string().optional()),
  S3_ACCESS_KEY_ID: z.preprocess(emptyToUndefined, z.string().optional()),
  S3_SECRET_ACCESS_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  STORAGE_MOCK: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  RATE_LIMIT_MAX: z.coerce.number().default(60),
})

export type AppEnv = z.infer<typeof envSchema>

let cached: AppEnv | null = null

export function getEnv(): AppEnv {
  if (cached) return cached
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.message}`)
  }
  cached = parsed.data
  return cached
}

export function getEnvSafe(): AppEnv | null {
  const parsed = envSchema.safeParse(process.env)
  return parsed.success ? parsed.data : null
}

export function resetEnvCache() {
  cached = null
}