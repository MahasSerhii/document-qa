import { z } from 'zod'

import { Locale } from '../../constants/api.enums'

export const TranscribeRequestSchema = z.object({ language: z.enum(Locale).default(Locale.En) })
