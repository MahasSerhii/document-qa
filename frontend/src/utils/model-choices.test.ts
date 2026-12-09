import { LlmProviderId } from '@generated/constants/api.enums'
import type { ModelOptions } from '@generated/openapi'

import { DEFAULT_SETTINGS } from '@constants/settings.constants'
import { buildChoiceGroups, currentChoiceValue, findChoice, needsSetup } from '@utils/model-choices'

const OPTIONS: ModelOptions = {
  searchOffline: false,
  providers: [
    {
      id: LlmProviderId.Server,
      label: 'Server',
      requiresKey: false,
      usesBaseUrl: false,
      available: true,
      models: [],
      defaultModel: 'gpt-4o-mini',
    },
    {
      id: LlmProviderId.Ollama,
      label: 'Local',
      requiresKey: false,
      usesBaseUrl: false,
      available: false,
      models: [],
      defaultModel: '',
    },
    {
      id: LlmProviderId.Anthropic,
      label: 'Claude',
      requiresKey: true,
      usesBaseUrl: false,
      available: true,
      models: [],
      defaultModel: '',
    },
  ],
}

describe('model choices', () => {
  it('lists available providers only, one choice per model', () => {
    const groups = buildChoiceGroups(OPTIONS, DEFAULT_SETTINGS)
    expect(groups.map((group) => group.provider.id)).toEqual([
      LlmProviderId.Server,
      LlmProviderId.Anthropic,
    ])
    expect(groups[1]?.choices.map((choice) => choice.model)).toEqual([''])
  })

  it('adds the model saved for the current provider to its group', () => {
    const settings = { ...DEFAULT_SETTINGS, provider: LlmProviderId.Anthropic, model: 'my-model' }
    const value = currentChoiceValue(settings, OPTIONS)
    const groups = buildChoiceGroups(OPTIONS, settings)
    expect(groups[1]?.choices.map((choice) => choice.model)).toEqual(['my-model'])
    expect(findChoice(groups, value)?.model).toBe('my-model')
  })

  it('asks for setup until a key is saved', () => {
    const claude = OPTIONS.providers.find((provider) => provider.id === LlmProviderId.Anthropic)
    if (!claude) throw new Error('fixture')
    expect(needsSetup(claude, DEFAULT_SETTINGS)).toBe(true)
    expect(
      needsSetup(claude, { ...DEFAULT_SETTINGS, apiKeys: { [LlmProviderId.Anthropic]: 'k' } }),
    ).toBe(false)
  })
})
