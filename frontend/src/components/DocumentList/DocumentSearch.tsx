'use client'

import { useCallback, type ChangeEvent } from 'react'

import { Input } from '@design-system'

import { useI18n } from '@contexts/I18nContext'

export type DocumentSearchProps = {
  value: string
  onChange: (value: string) => void
}

export const DocumentSearch = ({ value, onChange }: DocumentSearchProps) => {
  const { t } = useI18n()
  const change = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
    [onChange],
  )
  return (
    <Input
      type="search"
      value={value}
      onChange={change}
      className="h-9"
      aria-label={t('documents.search.label')}
      placeholder={t('documents.search.placeholder')}
    />
  )
}
