'use client'

import { useCallback } from 'react'

import { DocumentStatus } from '@generated/constants/api.enums'
import type { DocumentDto } from '@generated/openapi'
import {
  Badge,
  BadgeVariant,
  Button,
  ButtonSize,
  ButtonVariant,
  EyeIcon,
  PencilIcon,
  ROW,
  Show,
  Switch,
  TrashIcon,
} from '@design-system'

import { STATUS_BADGES } from '@constants/app.constants'
import { useDocumentPreview } from '@contexts/DocumentPreviewContext'
import { useI18n } from '@contexts/I18nContext'
import { useAsyncAction } from '@hooks/useAsyncAction'

export type DocumentActionsProps = {
  document: DocumentDto
  onRemove: (id: string) => Promise<void>
  onToggle: (id: string, active: boolean) => Promise<void>
  onEdit: () => void
}

export const DocumentActions = ({ document, onRemove, onToggle, onEdit }: DocumentActionsProps) => {
  const { t } = useI18n()
  const preview = useDocumentPreview()
  const badge = STATUS_BADGES[document.status]
  const handleRemove = useCallback(() => onRemove(document.id), [onRemove, document.id])
  const toggle = useCallback(
    (active: boolean) => onToggle(document.id, active),
    [onToggle, document.id],
  )
  const { run: handleToggle, isPending: isToggling } = useAsyncAction(toggle)
  const openPreview = useCallback(() => preview.open(document.id), [preview, document.id])

  return (
    <div className={ROW}>
      <Show when={document.isDefault}>
        <Badge variant={BadgeVariant.Info}>{t('documents.default')}</Badge>
      </Show>
      <Badge variant={badge.variant}>{t(badge.label)}</Badge>
      <Switch
        checked={document.isActive}
        onCheckedChange={handleToggle}
        disabled={isToggling}
        label={t('documents.useAsSource')}
      />
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.IconSm}
        aria-label={t('preview.open')}
        title={t('preview.open')}
        disabled={document.status !== DocumentStatus.Ready}
        onClick={openPreview}
      >
        <EyeIcon className="size-4" />
      </Button>
      <Show when={!document.isDefault}>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconSm}
          aria-label={t('documents.edit')}
          title={t('documents.edit')}
          onClick={onEdit}
        >
          <PencilIcon className="size-4" />
        </Button>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.Icon}
          aria-label={t('documents.delete')}
          onClick={handleRemove}
        >
          <TrashIcon />
        </Button>
      </Show>
    </div>
  )
}
