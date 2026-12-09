import { z } from 'zod'

export const TranscribeResponseSchema = z
  .object({ text: z.string() })
  .meta({ id: 'TranscribeResponse' })

export type TranscribeResponse = z.infer<typeof TranscribeResponseSchema>
