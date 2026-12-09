'use client'

import { useCallback, useState } from 'react'

import type { DocumentDto } from '@generated/openapi'
import {
  Badge,
  BadgeVariant,
  ROW,
  ROW_BETWEEN,
  Show,
  TEXT_ERROR,
  TEXT_MUTED,
  cn,
} from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import {
  DESCRIPTION_TEXT,
  INACTIVE_ITEM,
  LIST_ITEM,
  MIN_WIDTH_ZERO,
  TRUNCATE,
} from '@design-system/styles/app.styles'
import { getDocumentExtension } from '@utils/document-extension'

import { DescriptionEditor } from './DescriptionEditor'
import { DocumentActions } from './DocumentActions'

export type DocumentListItemProps = {
  document: DocumentDto
  onRemove: (id: string) => Promise<void>
  onDescribe: (id: string, description: string) => Promise<void>
  onToggle: (id: string, active: boolean) => Promise<void>
}

export const DocumentListItem = ({
  document,
  onRemove,
  onDescribe,
  onToggle,
}: DocumentListItemProps) => {
  const { t } = useI18n()
  const [isEditing, setIsEditing] = useState(false)
  const startEdit = useCallback(() => setIsEditing(true), [])
  const stopEdit = useCallback(() => setIsEditing(false), [])
  const save = useCallback(
    async (description: string) => {
      await onDescribe(document.id, description)
      setIsEditing(false)
    },
    [onDescribe, document.id],
  )
  const extension = getDocumentExtension(document)
  const description = document.isDefault ? t('documents.defaultDescription') : document.description

  return (
    <li className={LIST_ITEM}>
      <div className={ROW_BETWEEN}>
        <div className={cn(MIN_WIDTH_ZERO, !document.isActive && INACTIVE_ITEM)}>
          <div className={ROW}>
            <Show when={extension}>
              {(label) => (
                <Badge variant={BadgeVariant.Neutral} className="shrink-0">
                  {label}
                </Badge>
              )}
            </Show>
            <p className={TRUNCATE} title={document.title}>
              {document.title}
            </p>
          </div>
          <p className={TEXT_MUTED}>{t('documents.chunks', { count: document.chunkCount })}</p>
          <Show when={document.errorMessage}>
            {(message) => <p className={TEXT_ERROR}>{message}</p>}
          </Show>
        </div>
        <DocumentActions
          document={document}
          onRemove={onRemove}
          onToggle={onToggle}
          onEdit={startEdit}
        />
      </div>
      <Show
        when={isEditing}
        fallback={
          <Show when={description}>
            {(text) => (
              <p className={cn(TEXT_MUTED, DESCRIPTION_TEXT)} title={text}>
                {text}
              </p>
            )}
          </Show>
        }
      >
        <DescriptionEditor initial={document.description ?? ''} onSave={save} onCancel={stopEdit} />
      </Show>
    </li>
  )
}
