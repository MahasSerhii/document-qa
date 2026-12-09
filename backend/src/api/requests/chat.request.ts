import { z } from 'zod'

import { QUESTION_MAX_LENGTH } from '../../constants/api.constants'
import { Locale, RetrievalMode } from '../../constants/api.enums'
import { ModelSelectionSchema } from './model-selection.request'

export const ChatRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(QUESTION_MAX_LENGTH, 'validation.tooLong'),
  mode: z.enum(RetrievalMode).default(RetrievalMode.Hybrid),
  language: z.enum(Locale).default(Locale.En),
  replaceLast: z.boolean().default(false),
  model: ModelSelectionSchema.optional(),
})

export type ChatRequest = z.infer<typeof ChatRequestSchema>
export type ChatRequestInput = z.input<typeof ChatRequestSchema>
