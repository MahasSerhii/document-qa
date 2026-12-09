import { z } from 'zod'

import {
  DOCUMENT_DESCRIPTION_MAX_LENGTH,
  HTTP_PROTOCOLS,
  URL_MAX_LENGTH,
} from '../../constants/api.constants'

export const UrlIngestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(URL_MAX_LENGTH, 'validation.tooLong')
    .refine((value) => {
      try {
        return HTTP_PROTOCOLS.includes(new URL(value).protocol)
      } catch {
        return false
      }
    }, 'validation.invalidUrl'),
})

export const DocumentDescriptionSchema = z.object({
  description: z.string().trim().max(DOCUMENT_DESCRIPTION_MAX_LENGTH, 'validation.tooLong'),
})

export const DocumentActiveSchema = z.object({ active: z.boolean() })

export type UrlIngestInput = z.infer<typeof UrlIngestSchema>
export type DocumentDescriptionInput = z.infer<typeof DocumentDescriptionSchema>
export type DocumentActiveInput = z.infer<typeof DocumentActiveSchema>
