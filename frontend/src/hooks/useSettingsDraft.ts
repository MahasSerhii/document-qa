import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react'

import type { LlmProviderId } from '@generated/constants/api.enums'
import type { ModelOptions } from '@generated/openapi'

import { useSettings } from '@contexts/SettingsContext'
import type { LlmSettings } from '@app-types/settings.types'
import { findOption, isHttpUrl, settingsErrors } from '@utils/settings'
import { useProviderModels } from '@hooks/useProviderModels'

export const useSettingsDraft = (
  open: boolean,
  options: ModelOptions | null,
  preset: Partial<LlmSettings> | undefined,
  onClose: () => void,
) => {
  const { settings, save } = useSettings()
  const [draft, setDraft] = useState<LlmSettings>(settings)
  const [showErrors, setShowErrors] = useState(false)

  useEffect(() => {
    if (open) {
      setDraft({ ...settings, ...preset })
      setShowErrors(false)
    }
  }, [open, settings, preset])

  const option = findOption(options, draft.provider)
  const errors = useMemo(
    () => (showErrors ? settingsErrors(draft, option) : {}),
    [showErrors, draft, option],
  )

  const apiKey = draft.apiKeys[draft.provider] ?? ''
  const remote = useProviderModels({
    provider: draft.provider,
    enabled:
      Boolean(option?.requiresKey) && (!option?.usesBaseUrl || isHttpUrl(draft.baseUrl.trim())),
    apiKey,
    baseUrl: draft.baseUrl,
  })
  const models = option && option.models.length > 0 ? option.models : remote.models

  const changeProvider = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const provider = event.target.value as LlmProviderId
    setDraft((current) => ({ ...current, provider, model: '' }))
  }, [])
  const changeModel = useCallback(
    (model: string) => setDraft((current) => ({ ...current, model })),
    [],
  )
  const changeBaseUrl = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setDraft((current) => ({ ...current, baseUrl: event.target.value })),
    [],
  )
  const changeKey = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    setDraft((current) => ({
      ...current,
      apiKeys: { ...current.apiKeys, [current.provider]: value },
    }))
  }, [])

  const submit = useCallback(() => {
    setShowErrors(true)
    if (Object.keys(settingsErrors(draft, option)).length > 0) return
    save(draft)
    onClose()
  }, [draft, option, save, onClose])

  return {
    draft,
    option,
    errors,
    apiKey,
    models,
    modelsLoading: remote.loading,
    modelsError: remote.error,
    changeProvider,
    changeModel,
    changeBaseUrl,
    changeKey,
    submit,
  }
}
