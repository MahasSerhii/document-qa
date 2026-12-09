'use client'

import { useId } from 'react'

import { LlmProviderId } from '@generated/constants/api.enums'
import type { ModelOptions } from '@generated/openapi'
import {
  Alert,
  AlertVariant,
  Button,
  ButtonVariant,
  Modal,
  ROW,
  Show,
  STACK,
  TEXT_MUTED,
} from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import type { LlmSettings } from '@app-types/settings.types'
import { useSettingsDraft } from '@hooks/useSettingsDraft'

import { ModelField } from './ModelField'
import { ApiKeyField, BaseUrlField, ProviderField } from './SettingsFields'

export type SettingsDialogProps = {
  open: boolean
  onClose: () => void
  options: ModelOptions | null
  loadFailed: boolean
  preset?: Partial<LlmSettings>
}

export const SettingsDialog = ({
  open,
  onClose,
  options,
  loadFailed,
  preset,
}: SettingsDialogProps) => {
  const { t } = useI18n()
  const form = useSettingsDraft(open, options, preset, onClose)
  const { draft, option, errors } = form
  const ids = { provider: useId(), model: useId(), baseUrl: useId(), apiKey: useId() }
  const isLocalEmpty = draft.provider === LlmProviderId.Ollama && option?.models.length === 0

  return (
    <Modal
      open={open}
      title={t('settings.title')}
      closeLabel={t('settings.close')}
      onClose={onClose}
    >
      <div className={STACK}>
        <Show when={loadFailed}>
          <Alert variant={AlertVariant.Danger}>{t('error.network')}</Alert>
        </Show>
        <Show when={options?.searchOffline}>
          <Alert variant={AlertVariant.Warning}>{t('settings.searchOffline')}</Alert>
        </Show>
        <ProviderField
          id={ids.provider}
          options={options}
          value={draft.provider}
          onChange={form.changeProvider}
        />
        <Show when={isLocalEmpty}>
          <p className={TEXT_MUTED}>{t('settings.localHint')}</p>
        </Show>
        <Show when={draft.provider !== LlmProviderId.Server}>
          <ModelField
            id={ids.model}
            option={option}
            models={form.models}
            loading={form.modelsLoading}
            loadError={form.modelsError}
            hasKey={Boolean(form.apiKey.trim())}
            value={draft.model}
            error={errors.model}
            onChange={form.changeModel}
          />
        </Show>
        <Show when={option?.usesBaseUrl}>
          <BaseUrlField
            id={ids.baseUrl}
            value={draft.baseUrl}
            error={errors.baseUrl}
            onChange={form.changeBaseUrl}
          />
        </Show>
        <Show when={option?.requiresKey}>
          <ApiKeyField
            id={ids.apiKey}
            value={form.apiKey}
            error={errors.apiKey}
            onChange={form.changeKey}
          />
          <p className={TEXT_MUTED}>{t('settings.apiKey.note')}</p>
        </Show>
        <div className={ROW}>
          <Button onClick={form.submit}>{t('settings.save')}</Button>
          <Button variant={ButtonVariant.Ghost} onClick={onClose}>
            {t('chat.edit.cancel')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
