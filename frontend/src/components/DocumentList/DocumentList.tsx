'use client'

import type { DocumentDto } from '@generated/openapi'
import { Show, TEXT_MUTED } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { LIST_RESET } from '@design-system/styles/app.styles'

import { DocumentListItem } from './DocumentListItem'

export type DocumentListProps = {
  documents: DocumentDto[]
  onRemove: (id: string) => Promise<void>
  onDescribe: (id: string, description: string) => Promise<void>
  onToggle: (id: string, active: boolean) => Promise<void>
  isFiltered?: boolean
}

export const DocumentList = ({
  documents,
  onRemove,
  onDescribe,
  onToggle,
  isFiltered = false,
}: DocumentListProps) => {
  const { t } = useI18n()
  return (
    <Show
      when={documents.length > 0}
      fallback={
        <p className={TEXT_MUTED}>{t(isFiltered ? 'documents.noMatches' : 'documents.empty')}</p>
      }
    >
      <ul className={LIST_RESET}>
        {documents.map((document) => (
          <DocumentListItem
            key={document.id}
            document={document}
            onRemove={onRemove}
            onDescribe={onDescribe}
            onToggle={onToggle}
          />
        ))}
      </ul>
    </Show>
  )
}
