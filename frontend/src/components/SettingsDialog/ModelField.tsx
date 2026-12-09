'use client'

import type { MessageKey } from '@locales'
import type { ProviderOption } from '@generated/openapi'
import { FormField, Input, Select, Show, STACK_TIGHT, TEXT_MUTED } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { CUSTOM_CHOICE, useModelChoice } from '@hooks/useModelChoice'

export type ModelFieldProps = {
  id: string
  option: ProviderOption | undefined
  models: string[]
  loading?: boolean
  loadError?: MessageKey | null
  hasKey?: boolean
  value: string
  error?: MessageKey
  onChange: (model: string) => void
}

export const ModelField = ({
  id,
  option,
  models,
  loading = false,
  loadError = null,
  hasKey = true,
  value,
  error,
  onChange,
}: ModelFieldProps) => {
  const { t } = useI18n()
  const { isCustom, selected, choose, type } = useModelChoice(option?.id, models, value, onChange)
  const hasList = models.length > 0
  const defaultModel = option?.defaultModel ?? ''
  const defaultLabel = defaultModel
    ? `${defaultModel} (${t('settings.model.default')})`
    : t('settings.model.choose')

  const shownError = error ?? loadError
  const needsKey = Boolean(option?.requiresKey) && !hasKey
  const hint = (needsKey && 'settings.models.needKey') || (loading && 'settings.models.loading')

  return (
    <FormField
      id={id}
      label={t('settings.model.label')}
      info={t('info.model')}
      infoLabel={t('info.label')}
      error={shownError ? t(shownError) : undefined}
    >
      <div className={STACK_TIGHT}>
        <Show when={hasList}>
          <Select id={id} value={selected} invalid={Boolean(error) && !isCustom} onChange={choose}>
            <option value="">{defaultLabel}</option>
            {models.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
            <option value={CUSTOM_CHOICE}>{t('settings.model.other')}</option>
          </Select>
        </Show>
        <Show when={isCustom || !hasList}>
          <Input
            id={hasList ? undefined : id}
            aria-label={t('settings.model.label')}
            value={value}
            invalid={Boolean(error)}
            placeholder={defaultModel || t('settings.model.placeholder')}
            onChange={type}
          />
        </Show>
        <Show when={Boolean(hint)}>
          <p className={TEXT_MUTED}>{hint ? t(hint) : null}</p>
        </Show>
      </div>
    </FormField>
  )
}
