import type { LlmProviderId } from '@generated/constants/api.enums'

export interface LlmSettings {
  provider: LlmProviderId
  model: string
  baseUrl: string
  apiKeys: Partial<Record<LlmProviderId, string>>
}

export enum SettingsField {
  Model = 'model',
  BaseUrl = 'baseUrl',
  ApiKey = 'apiKey',
}
