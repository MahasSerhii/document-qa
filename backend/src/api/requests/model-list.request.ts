import { ModelSelectionSchema } from './model-selection.request'
import type { z } from 'zod'

export const ModelListRequestSchema = ModelSelectionSchema.pick({ provider: true, baseUrl: true })

export type ModelListRequest = z.infer<typeof ModelListRequestSchema>
