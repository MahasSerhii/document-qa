import { LlmProviderId } from '../constants/api.enums'

import type { AppConfig } from '../config/env.schema'

import { ChatModelResolver } from '../services/chat-model.resolver'

const resolver = (overrides: Partial<AppConfig> = {}) =>
  new ChatModelResolver({ OLLAMA_BASE_URL: '', ...overrides } as AppConfig)

describe('ChatModelResolver', () => {
  it('uses the server default when nothing or "server" is chosen', () => {
    expect(resolver().resolve(undefined, undefined)).toBeNull()
    expect(resolver().resolve({ provider: LlmProviderId.Server }, undefined)).toBeNull()
  })

  it('requires an API key for cloud providers', () => {
    expect(() => resolver().resolve({ provider: LlmProviderId.OpenAi }, undefined)).toThrow()
    expect(() => resolver().resolve({ provider: LlmProviderId.Anthropic }, undefined)).toThrow()
  })

  it('needs a model name for cloud providers, because the list comes from the provider', () => {
    expect(() => resolver().resolve({ provider: LlmProviderId.Anthropic }, 'sk-ant-test')).toThrow()
    const resolved = resolver().resolve(
      { provider: LlmProviderId.Anthropic, model: 'any-model' },
      'sk-ant-test',
    )
    expect(resolved?.model).toBe('any-model')
  })

  it('refuses local models when Ollama is not configured', () => {
    expect(() =>
      resolver().resolve({ provider: LlmProviderId.Ollama, model: 'qwen2.5:7b' }, undefined),
    ).toThrow(/not set up/)
  })

  it('needs a model name for local models', () => {
    const config = { OLLAMA_BASE_URL: 'http://127.0.0.1:11434/v1' }
    expect(() => resolver(config).resolve({ provider: LlmProviderId.Ollama }, undefined)).toThrow()
    expect(
      resolver(config).resolve({ provider: LlmProviderId.Ollama, model: 'qwen2.5:7b' }, undefined)
        ?.model,
    ).toBe('qwen2.5:7b')
  })

  it('never lets a visitor point the server at a private address', () => {
    expect(() =>
      resolver().resolve(
        { provider: LlmProviderId.Custom, model: 'm', baseUrl: 'http://127.0.0.1:8080/v1' },
        'key',
      ),
    ).toThrow()
  })
})
