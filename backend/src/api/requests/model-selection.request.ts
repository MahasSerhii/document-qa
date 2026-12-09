import { z } from 'zod'

import {
  HTTP_PROTOCOLS,
  MODEL_NAME_MAX_LENGTH,
  URL_MAX_LENGTH,
} from '../../constants/api.constants'
import { LlmProviderId } from '../../constants/api.enums'

const isHttpUrl = (value: string): boolean => {
  try {
    return HTTP_PROTOCOLS.includes(new URL(value).protocol)
  } catch {
    return false
  }
}

export const ModelSelectionSchema = z.object({
  provider: z.enum(LlmProviderId),
  model: z.string().trim().max(MODEL_NAME_MAX_LENGTH, 'validation.tooLong').optional(),
  baseUrl: z
    .string()
    .trim()
    .max(URL_MAX_LENGTH, 'validation.tooLong')
    .refine(isHttpUrl, 'validation.invalidUrl')
    .optional(),
})

export type ModelSelection = z.infer<typeof ModelSelectionSchema>
