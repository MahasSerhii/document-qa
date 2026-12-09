import { DOCUMENT_TITLE_MAX_LENGTH } from '../../constants/documents.constants'
import { z } from 'zod'

import { DocumentSourceTypeSchema, DocumentStatusSchema } from './enums.response'

export const DocumentDtoSchema = z
  .object({
    id: z.string(),
    title: z.string().max(DOCUMENT_TITLE_MAX_LENGTH),
    sourceType: DocumentSourceTypeSchema,
    sourceRef: z.string(),
    status: DocumentStatusSchema,
    errorMessage: z.string().nullable(),
    description: z.string().nullable(),
    isDefault: z.boolean(),
    isActive: z.boolean(),
    chunkCount: z.number().int().nonnegative(),
    createdAt: z.string(),
  })
  .meta({ id: 'DocumentDto' })

export const DocumentPreviewSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    sourceType: DocumentSourceTypeSchema,
    sourceRef: z.string(),
    content: z.string(),
  })
  .meta({ id: 'DocumentPreview' })

export const DocumentListSchema = z.array(DocumentDtoSchema)

export type DocumentDto = z.infer<typeof DocumentDtoSchema>
export type DocumentPreview = z.infer<typeof DocumentPreviewSchema>
