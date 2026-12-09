import { z } from 'zod'

import { LlmProviderIdSchema } from './enums.response'

const ProviderOptionSchema = z
  .object({
    id: LlmProviderIdSchema,
    label: z.string(),
    requiresKey: z.boolean(),
    usesBaseUrl: z.boolean(),
    available: z.boolean(),
    models: z.array(z.string()),
    defaultModel: z.string(),
  })
  .meta({ id: 'ProviderOption' })

export const ModelOptionsSchema = z
  .object({ searchOffline: z.boolean(), providers: z.array(ProviderOptionSchema) })
  .meta({ id: 'ModelOptions' })

export type ProviderOption = z.infer<typeof ProviderOptionSchema>
export type ModelOptions = z.infer<typeof ModelOptionsSchema>
