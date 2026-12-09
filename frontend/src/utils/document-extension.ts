import { DocumentSourceType } from '@generated/constants/api.enums'
import type { DocumentDto } from '@generated/openapi'

import { URL_BADGE_LABEL } from '@constants/app.constants'

export const getDocumentExtension = ({
  sourceType,
  sourceRef,
}: Pick<DocumentDto, 'sourceType' | 'sourceRef'>): string | null => {
  if (sourceType === DocumentSourceType.Url) return URL_BADGE_LABEL
  const dot = sourceRef.lastIndexOf('.')
  if (dot <= 0 || dot === sourceRef.length - 1) return null
  return sourceRef.slice(dot + 1).toUpperCase()
}
