import { EnvSchema } from './env.schema'
import type { AppConfig } from './env.schema'

export const APP_CONFIG = Symbol('APP_CONFIG')

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): AppConfig => {
  const parsed = EnvSchema.safeParse(env)
  if (parsed.success) return parsed.data
  const problems = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
  throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`)
}
