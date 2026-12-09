'use client'

import { Badge, BadgeVariant, ROW_BETWEEN, TEXT_LABEL } from '@design-system'

import { useI18n } from '@contexts/I18nContext'

export type DocumentListHeaderProps = {
  count: number
  total?: number
}

export const DocumentListHeader = ({ count, total = count }: DocumentListHeaderProps) => {
  const { t } = useI18n()
  return (
    <div className={ROW_BETWEEN}>
      <h3 className={TEXT_LABEL}>{t('documents.listLabel')}</h3>
      <Badge variant={BadgeVariant.Neutral} aria-label={t('documents.count', { count: total })}>
        {count === total ? count : `${count}/${total}`}
      </Badge>
    </div>
  )
}
