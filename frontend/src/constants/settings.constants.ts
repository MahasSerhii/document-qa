import { LlmProviderId } from '@generated/constants/api.enums'

import type { LlmSettings } from '@app-types/settings.types'

export const SETTINGS_STORAGE_KEY = 'document-qa.llm-settings'
export const API_KEYS_STORAGE_KEY = 'document-qa.api-keys'

export const DEFAULT_SETTINGS: LlmSettings = {
  provider: LlmProviderId.Server,
  model: '',
  baseUrl: '',
  apiKeys: {},
}
