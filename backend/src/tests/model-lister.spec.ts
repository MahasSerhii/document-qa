import { LlmProviderId } from '../constants/api.enums'
import { ModelListerService } from '../services/model-lister.service'
import { isChatModelId } from '../utils/model-filter'

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status })

const stubFetch = (response: Response) => {
  const mock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => vi.unstubAllGlobals())

describe('isChatModelId', () => {
  it('keeps chat models and drops embeddings, audio and image models', () => {
    for (const id of ['gpt-4o', 'gpt-4.1-mini', 'o3', 'chatgpt-4o-latest'])
      expect(isChatModelId(id)).toBe(true)
    for (const id of [
      'text-embedding-3-small',
      'whisper-1',
      'tts-1',
      'dall-e-3',
      'gpt-image-1',
      'gpt-4o-realtime-preview',
      'omni-moderation-latest',
    ])
      expect(isChatModelId(id)).toBe(false)
  })
})

describe('ModelListerService', () => {
  const service = new ModelListerService()

  it('asks OpenAI with the key and returns the chat models sorted', async () => {
    const mock = stubFetch(
      jsonResponse({
        data: [{ id: 'whisper-1' }, { id: 'gpt-4o' }, { id: 'gpt-4o-mini' }, { id: 'gpt-4o' }],
      }),
    )
    const models = await service.list({ provider: LlmProviderId.OpenAi }, 'sk-test')
    expect(models).toEqual(['gpt-4o', 'gpt-4o-mini'])
    expect(mock.mock.calls[0]?.[0]).toBe('https://api.openai.com/v1/models')
    expect(mock.mock.calls[0]?.[1].headers).toEqual({ Authorization: 'Bearer sk-test' })
  })

  it('asks Anthropic with its own headers and returns every model', async () => {
    const mock = stubFetch(jsonResponse({ data: [{ id: 'b-model' }, { id: 'a-model' }] }))
    const models = await service.list({ provider: LlmProviderId.Anthropic }, 'sk-ant')
    expect(models).toEqual(['a-model', 'b-model'])
    expect(mock.mock.calls[0]?.[1].headers).toEqual({
      'x-api-key': 'sk-ant',
      'anthropic-version': '2023-06-01',
    })
  })

  it('needs a key and, for custom servers, an address', async () => {
    await expect(service.list({ provider: LlmProviderId.OpenAi }, undefined)).rejects.toThrow()
    await expect(service.list({ provider: LlmProviderId.Custom }, 'k')).rejects.toThrow()
    await expect(service.list({ provider: LlmProviderId.Ollama }, 'k')).rejects.toThrow()
  })

  it('blocks private addresses for custom servers', async () => {
    await expect(
      service.list({ provider: LlmProviderId.Custom, baseUrl: 'http://127.0.0.1:8000/v1' }, 'k'),
    ).rejects.toThrow()
  })

  it('reports a rejected key separately from a provider failure', async () => {
    stubFetch(jsonResponse({}, 401))
    await expect(service.list({ provider: LlmProviderId.OpenAi }, 'bad')).rejects.toMatchObject({
      fields: [{ path: 'apiKey', message: 'validation.apiKeyRejected' }],
    })
    stubFetch(jsonResponse({}, 500))
    await expect(service.list({ provider: LlmProviderId.OpenAi }, 'k')).rejects.toThrow(
      /could not list/,
    )
    stubFetch(jsonResponse({ nope: true }))
    await expect(service.list({ provider: LlmProviderId.OpenAi }, 'k')).rejects.toThrow(
      /unexpected/,
    )
  })
})
