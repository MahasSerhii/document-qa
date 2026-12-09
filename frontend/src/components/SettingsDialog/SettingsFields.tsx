'use client'

import type { ChangeEvent } from 'react'

import type { MessageKey } from '@locales'
import type { ModelOptions, ProviderOption } from '@generated/openapi'
import { FormField, Input, Select } from '@design-system'

import { useI18n } from '@contexts/I18nContext'

export type ProviderFieldProps = {
  id: string
  options: ModelOptions | null
  value: string
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void
}

export const ProviderField = ({ id, options, value, onChange }: ProviderFieldProps) => {
  const { t } = useI18n()
  return (
    <FormField
      id={id}
      label={t('settings.provider.label')}
      info={t('info.provider')}
      infoLabel={t('info.label')}
    >
      <Select id={id} value={value} onChange={onChange}>
        {(options?.providers ?? []).map((provider: ProviderOption) => (
          <option key={provider.id} value={provider.id} disabled={!provider.available}>
            {provider.label}
            {provider.available ? '' : ` (${t('settings.unavailable')})`}
          </option>
        ))}
      </Select>
    </FormField>
  )
}

export type TextSettingFieldProps = {
  id: string
  value: string
  error?: MessageKey
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}

export const BaseUrlField = ({ id, value, error, onChange }: TextSettingFieldProps) => {
  const { t } = useI18n()
  return (
    <FormField
      id={id}
      label={t('settings.baseUrl.label')}
      info={t('info.baseUrl')}
      infoLabel={t('info.label')}
      error={error ? t(error) : undefined}
    >
      <Input
        id={id}
        type="url"
        value={value}
        invalid={Boolean(error)}
        placeholder={t('settings.baseUrl.placeholder')}
        onChange={onChange}
      />
    </FormField>
  )
}

export const ApiKeyField = ({ id, value, error, onChange }: TextSettingFieldProps) => {
  const { t } = useI18n()
  return (
    <FormField
      id={id}
      label={t('settings.apiKey.label')}
      info={t('info.apiKey')}
      infoLabel={t('info.label')}
      error={error ? t(error) : undefined}
    >
      <Input
        id={id}
        type="password"
        autoComplete="off"
        value={value}
        invalid={Boolean(error)}
        placeholder={t('settings.apiKey.placeholder')}
        onChange={onChange}
      />
    </FormField>
  )
}
