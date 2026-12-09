import { LlmProviderId } from '@generated/constants/api.enums'
import type { ProviderOption } from '@generated/openapi'

import {
  API_KEYS_STORAGE_KEY,
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
} from '@constants/settings.constants'
import {
  apiKeyOf,
  readSettings,
  settingsErrors,
  toModelSelection,
  writeSettings,
} from '@utils/settings'

const option = (overrides: Partial<ProviderOption>): ProviderOption => ({
  id: LlmProviderId.OpenAi,
  label: 'OpenAI',
  requiresKey: true,
  usesBaseUrl: false,
  available: true,
  models: [],
  defaultModel: 'gpt-4o-mini',
  ...overrides,
})

describe('settings helpers', () => {
  it('sends nothing for the server default', () => {
    expect(toModelSelection(DEFAULT_SETTINGS)).toBeUndefined()
  })

  it('sends provider and trimmed model for a chosen provider', () => {
    const selection = toModelSelection({
      ...DEFAULT_SETTINGS,
      provider: LlmProviderId.Anthropic,
      model: ' claude-sonnet-5-5 ',
    })
    expect(selection).toEqual({
      provider: LlmProviderId.Anthropic,
      model: 'claude-sonnet-5-5',
      baseUrl: undefined,
    })
  })

  it('uses the key of the selected provider only', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      provider: LlmProviderId.OpenAi,
      apiKeys: { [LlmProviderId.Anthropic]: 'a', [LlmProviderId.OpenAi]: ' o ' },
    }
    expect(apiKeyOf(settings)).toBe('o')
  })

  it('requires a key for cloud providers', () => {
    const draft = { ...DEFAULT_SETTINGS, provider: LlmProviderId.OpenAi }
    expect(settingsErrors(draft, option({}))).toEqual({ apiKey: 'validation.apiKeyRequired' })
  })

  it('requires a valid address and model for other services', () => {
    const draft = { ...DEFAULT_SETTINGS, provider: LlmProviderId.Custom, baseUrl: 'nope' }
    const errors = settingsErrors(
      draft,
      option({ id: LlmProviderId.Custom, usesBaseUrl: true, defaultModel: '' }),
    )
    expect(errors).toEqual({
      apiKey: 'validation.apiKeyRequired',
      baseUrl: 'validation.invalidUrl',
      model: 'validation.required',
    })
  })

  it('needs nothing for local models beyond a model name', () => {
    const draft = { ...DEFAULT_SETTINGS, provider: LlmProviderId.Ollama, model: 'qwen2.5:7b' }
    expect(
      settingsErrors(
        draft,
        option({ id: LlmProviderId.Ollama, requiresKey: false, defaultModel: '' }),
      ),
    ).toEqual({})
  })
})

describe('settings storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  it('keeps API keys in the tab session and everything else on the device', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      provider: LlmProviderId.OpenAi,
      apiKeys: { [LlmProviderId.OpenAi]: 'sk-secret' },
    }
    expect(writeSettings(settings)).toBe(true)
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).not.toContain('sk-secret')
    expect(window.sessionStorage.getItem(API_KEYS_STORAGE_KEY)).toContain('sk-secret')
    expect(readSettings()).toEqual(settings)
  })

  it('forgets keys when the tab session ends', () => {
    writeSettings({ ...DEFAULT_SETTINGS, apiKeys: { [LlmProviderId.OpenAi]: 'sk-secret' } })
    window.sessionStorage.clear()
    expect(readSettings().apiKeys).toEqual({})
  })

  it('moves keys saved by an earlier version out of localStorage', () => {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        provider: LlmProviderId.OpenAi,
        model: '',
        baseUrl: '',
        apiKeys: { [LlmProviderId.OpenAi]: 'sk-old' },
      }),
    )
    expect(readSettings().apiKeys).toEqual({ [LlmProviderId.OpenAi]: 'sk-old' })
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).not.toContain('sk-old')
    expect(window.sessionStorage.getItem(API_KEYS_STORAGE_KEY)).toContain('sk-old')
  })
})
