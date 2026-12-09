import { z } from 'zod'

export const ModelListSchema = z.object({ models: z.array(z.string()) }).meta({ id: 'ModelList' })

export type ModelList = z.infer<typeof ModelListSchema>
