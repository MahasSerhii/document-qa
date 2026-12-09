import { z } from 'zod'

import { LlmProviderId } from '@generated/constants/api.enums'
import type { MessageKey } from '@locales'
import type { ModelSelection } from '@generated/api/requests/model-selection.request'

import type { ModelOptions, ProviderOption } from '@generated/openapi'
import {
  API_KEYS_STORAGE_KEY,
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
} from '@constants/settings.constants'
import { SettingsField, type LlmSettings } from '@app-types/settings.types'

const ApiKeysSchema = z.record(z.string(), z.string())

const StoredSettingsSchema = z.object({
  provider: z.enum(LlmProviderId),
  model: z.string(),
  baseUrl: z.string(),
  apiKeys: ApiKeysSchema.optional(),
})

const readSessionKeys = (): LlmSettings['apiKeys'] => {
  try {
    const raw = window.sessionStorage.getItem(API_KEYS_STORAGE_KEY)
    const parsed = ApiKeysSchema.safeParse(raw ? JSON.parse(raw) : {})
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

export const writeSettings = (settings: LlmSettings): boolean => {
  try {
    const { apiKeys, ...rest } = settings
    window.sessionStorage.setItem(API_KEYS_STORAGE_KEY, JSON.stringify(apiKeys))
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(rest))
    return true
  } catch {
    return false
  }
}

export const readSettings = (): LlmSettings => {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = StoredSettingsSchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return DEFAULT_SETTINGS
    const { apiKeys: legacyKeys, ...rest } = parsed.data
    const settings = { ...rest, apiKeys: { ...legacyKeys, ...readSessionKeys() } }
    if (legacyKeys) writeSettings(settings)
    return settings
  } catch {
    return DEFAULT_SETTINGS
  }
}

export const apiKeyOf = (settings: LlmSettings): string | undefined =>
  settings.apiKeys[settings.provider]?.trim() || undefined

export const toModelSelection = (settings: LlmSettings): ModelSelection | undefined => {
  if (settings.provider === LlmProviderId.Server) return undefined
  return {
    provider: settings.provider,
    model: settings.model.trim() || undefined,
    baseUrl: settings.baseUrl.trim() || undefined,
  }
}

export const isHttpUrl = (value: string): boolean => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

export const settingsErrors = (
  draft: LlmSettings,
  option: ProviderOption | undefined,
): Partial<Record<SettingsField, MessageKey>> => {
  const errors: Partial<Record<SettingsField, MessageKey>> = {}
  if (!option) return errors
  if (option.requiresKey && !apiKeyOf(draft))
    errors[SettingsField.ApiKey] = 'validation.apiKeyRequired'
  if (option.usesBaseUrl && !isHttpUrl(draft.baseUrl.trim()))
    errors[SettingsField.BaseUrl] = 'validation.invalidUrl'
  if (!option.defaultModel && option.id !== LlmProviderId.Server && !draft.model.trim())
    errors[SettingsField.Model] = 'validation.required'
  return errors
}

export const findOption = (
  options: ModelOptions | null,
  provider: LlmProviderId,
): ProviderOption | undefined => options?.providers.find((option) => option.id === provider)
