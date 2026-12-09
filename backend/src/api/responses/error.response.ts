import { z } from 'zod'

import { ErrorCodeSchema } from './enums.response'

const FieldErrorSchema = z
  .object({ path: z.string(), message: z.string() })
  .meta({ id: 'FieldError' })

export const ErrorBodySchema = z
  .object({
    error: z.object({
      code: ErrorCodeSchema,
      message: z.string(),
      requestId: z.string(),
      fields: z.array(FieldErrorSchema).optional(),
    }),
  })
  .meta({ id: 'ErrorBody' })

export type FieldError = z.infer<typeof FieldErrorSchema>
export type ErrorBody = z.infer<typeof ErrorBodySchema>
