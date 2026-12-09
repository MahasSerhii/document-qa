import { z } from 'zod'

import { LlmProviderId } from '@generated/constants/api.enums'
import type { ModelOptions, ProviderOption } from '@generated/openapi'

import type { LlmSettings } from '@app-types/settings.types'

const SEPARATOR = '::'
const ProviderIdSchema = z.enum(LlmProviderId)

export interface ModelChoice {
  value: string
  provider: LlmProviderId
  model: string
  label: string
}

export interface ModelChoiceGroup {
  provider: ProviderOption
  choices: ModelChoice[]
}

const encode = (provider: LlmProviderId, model: string): string => `${provider}${SEPARATOR}${model}`

const choicesOf = (provider: ProviderOption, saved: string): ModelChoice[] => {
  const listed = provider.models.length > 0 ? provider.models : [provider.defaultModel]
  const models = saved && !listed.includes(saved) ? [...listed.filter(Boolean), saved] : listed
  const id = ProviderIdSchema.parse(provider.id)
  return models.map((model) => ({
    value: encode(id, model),
    provider: id,
    model,
    label: model || provider.label,
  }))
}

export const buildChoiceGroups = (
  options: ModelOptions | null,
  settings: LlmSettings,
): ModelChoiceGroup[] =>
  (options?.providers ?? [])
    .filter((provider) => provider.available)
    .map((provider) => ({
      provider,
      choices: choicesOf(provider, provider.id === settings.provider ? settings.model.trim() : ''),
    }))

export const currentChoiceValue = (settings: LlmSettings, options: ModelOptions | null): string => {
  const option = options?.providers.find((provider) => provider.id === settings.provider)
  return encode(settings.provider, settings.model.trim() || option?.defaultModel || '')
}

export const findChoice = (groups: ModelChoiceGroup[], value: string): ModelChoice | undefined =>
  groups.flatMap((group) => group.choices).find((choice) => choice.value === value)

export const needsSetup = (provider: ProviderOption, settings: LlmSettings): boolean =>
  (provider.requiresKey && !settings.apiKeys[provider.id]?.trim()) ||
  (provider.usesBaseUrl && !settings.baseUrl.trim())

export const isServerChoice = (choice: ModelChoice): boolean =>
  choice.provider === LlmProviderId.Server
