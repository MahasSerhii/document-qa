import { LlmProviderId } from '../constants/api.enums'

import { OLLAMA_PRESET, PROVIDER_PRESETS } from '../utils/model-catalog'

describe('model catalog', () => {
  it('predefines no models: the lists come from the provider itself', () => {
    for (const preset of [...Object.values(PROVIDER_PRESETS), OLLAMA_PRESET]) {
      expect(preset.models).toEqual([])
      expect(preset.defaultModel).toBe('')
    }
  })

  it('needs no key for the server default and Ollama, and a base URL only for custom', () => {
    expect(PROVIDER_PRESETS[LlmProviderId.Server].requiresKey).toBe(false)
    expect(OLLAMA_PRESET.requiresKey).toBe(false)
    expect(PROVIDER_PRESETS[LlmProviderId.Custom].usesBaseUrl).toBe(true)
    expect(PROVIDER_PRESETS[LlmProviderId.OpenAi].usesBaseUrl).toBe(false)
  })

  it('gives every preset a label', () => {
    for (const preset of [...Object.values(PROVIDER_PRESETS), OLLAMA_PRESET])
      expect(preset.label.length).toBeGreaterThan(0)
  })
})
