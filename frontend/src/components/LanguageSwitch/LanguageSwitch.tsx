'use client'

import { useCallback, type ChangeEvent } from 'react'

import { Locale } from '@generated/constants/api.enums'
import { Select } from '@design-system'

import { LOCALE_LABELS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'

const LOCALES = Object.values(Locale).sort((a, b) =>
  LOCALE_LABELS[a].localeCompare(LOCALE_LABELS[b]),
)

export const LanguageSwitch = () => {
  const { locale, setLocale, t } = useI18n()
  const change = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setLocale(event.target.value as Locale),
    [setLocale],
  )
  return (
    <Select value={locale} aria-label={t('language.label')} onChange={change} className="w-auto">
      {LOCALES.map((option) => (
        <option key={option} value={option}>
          {LOCALE_LABELS[option]}
        </option>
      ))}
    </Select>
  )
}
