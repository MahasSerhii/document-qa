import { estimateCostUsd } from '../utils/cost.util'
import { FakeProvider } from '../providers/fake.provider'
import { UsageKind } from '../models/llm.models'
import type { AppConfig } from '../config/env.schema'
import { LlmService } from '../services/llm.service'
import type { AppLogger } from '../services/app-logger.service'
import type { LlmProvider } from '../models/llm.models'
import type { UsageRepository } from '../repositories/usage.repository'
import { ErrorCode } from '../constants/api.enums'

const config = {
  LLM_PRICE_INPUT_PER_MTOK: 0.15,
  LLM_PRICE_OUTPUT_PER_MTOK: 0.6,
  LLM_PRICE_EMBED_PER_MTOK: 0.02,
  LLM_PRICE_TRANSCRIBE_PER_MINUTE: 0.006,
} as AppConfig

describe('estimateCostUsd', () => {
  it('prices chat input and output separately', () => {
    expect(
      estimateCostUsd(UsageKind.Chat, { tokensIn: 1_000_000, tokensOut: 1_000_000 }, config),
    ).toBeCloseTo(0.75)
  })

  it('prices embeddings by input tokens', () => {
    expect(
      estimateCostUsd(UsageKind.Embedding, { tokensIn: 500_000, tokensOut: 0 }, config),
    ).toBeCloseTo(0.01)
  })

  it('logs transcription as the upper bound for the audio cap', () => {
    expect(
      estimateCostUsd(UsageKind.Transcription, { tokensIn: 0, tokensOut: 0 }, config),
    ).toBeCloseTo(0.003)
  })
})

describe('FakeProvider', () => {
  const provider = new FakeProvider(64)

  it('produces deterministic unit vectors where similar text is closer', async () => {
    const { vectors } = await provider.embed([
      'backup retention policy',
      'backup retention period',
      'office coffee machine',
    ])
    const dot = (a: number[], b: number[]) =>
      a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0)
    expect(dot(vectors[0] ?? [], vectors[0] ?? [])).toBeCloseTo(1)
    expect(dot(vectors[0] ?? [], vectors[1] ?? [])).toBeGreaterThan(
      dot(vectors[0] ?? [], vectors[2] ?? []),
    )
  })

  it('answers extractively with a citation or refuses without passages', async () => {
    const withPassage = provider.streamChat({
      system: '',
      user: 'Passages:\n[1] (Doc)\nBackups run nightly.\n\nQuestion: when?',
    })
    let text = ''
    for await (const piece of withPassage.textStream) text += piece
    expect(text).toContain('Backups run nightly.')
    expect(text).toContain('[1]')

    const none = provider.streamChat({ system: '', user: 'Question: nothing' })
    let refusal = ''
    for await (const piece of none.textStream) refusal += piece
    expect(refusal).toBe('NOT_FOUND')
  })
})

describe('OllamaProvider', () => {
  it('rejects server-side transcription with a typed error', async () => {
    const { OllamaProvider } = await import('../providers/ollama.provider')
    const provider = new OllamaProvider({ LLM_API_KEY: '', LLM_BASE_URL: '' } as AppConfig)
    await expect(provider.transcribe()).rejects.toMatchObject({ code: 'LLM_FAILED' })
  })
})

describe('LlmService provider failures', () => {
  const build = () => {
    const provider = {
      embed: async () =>
        Promise.reject(new Error('connect ECONNREFUSED 10.0.0.5:11434 key sk-abc')),
    } as unknown as LlmProvider
    const usage = { monthToDateCostUsd: async () => 0 } as unknown as UsageRepository
    const logger = { error: vi.fn() }
    const settings = { MONTHLY_BUDGET_USD: 10, LLM_KILL_SWITCH: false } as AppConfig
    const service = new LlmService(provider, usage, logger as unknown as AppLogger, settings)
    return { service, logger }
  }

  it('hides the provider text from visitors and logs it instead', async () => {
    const { service, logger } = build()
    const error = await service.embed(['text']).catch((cause) => cause)
    expect(error.code).toBe(ErrorCode.LlmFailed)
    expect(error.message).toBe('The AI provider failed. Try again.')
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('ECONNREFUSED'))
  })
})

describe('LlmService token estimates', () => {
  const build = (reported: { tokensIn: number; tokensOut: number }, embedTokens = 0) => {
    const provider = {
      embed: async () => ({ vectors: [[1]], tokens: embedTokens }),
      streamChat: () => ({
        textStream: (async function* () {
          yield 'Backups run '
          yield 'nightly [1].'
        })(),
        usage: async () => reported,
      }),
    } as unknown as LlmProvider
    const record = vi.fn()
    const usage = {
      monthToDateCostUsd: async () => 0,
      record,
    } as unknown as UsageRepository
    const logger = { error: vi.fn(), event: vi.fn() }
    const settings = {
      MONTHLY_BUDGET_USD: 10,
      LLM_KILL_SWITCH: false,
      LLM_CHAT_MODEL: 'm',
      LLM_EMBEDDING_MODEL: 'e',
      LLM_PRICE_INPUT_PER_MTOK: 1,
      LLM_PRICE_OUTPUT_PER_MTOK: 1,
      LLM_PRICE_EMBED_PER_MTOK: 1,
    } as AppConfig
    return {
      service: new LlmService(provider, usage, logger as unknown as AppLogger, settings),
      record,
    }
  }

  const drain = async (stream: { textStream: AsyncIterable<string> }) => {
    for await (const piece of stream.textStream) void piece
  }

  it('counts the prompt and the answer itself when the provider reports no usage', async () => {
    const { service, record } = build({ tokensIn: 0, tokensOut: 0 })
    const stream = await service.streamChat(
      {
        system: 'Answer from the passages.',
        user: 'Passages: backups run nightly. Question: when?',
      },
      new AbortController().signal,
    )
    await drain(stream)
    const metered = await stream.finish()
    expect(metered.usage.tokensIn).toBeGreaterThan(10)
    expect(metered.usage.tokensOut).toBeGreaterThan(3)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ tokensIn: metered.usage.tokensIn }),
    )
  })

  it('keeps the numbers the provider reports', async () => {
    const { service } = build({ tokensIn: 123, tokensOut: 45 })
    const stream = await service.streamChat(
      { system: 's', user: 'u' },
      new AbortController().signal,
    )
    await drain(stream)
    expect((await stream.finish()).usage).toEqual({ tokensIn: 123, tokensOut: 45 })
  })

  it('counts embedding tokens itself when the provider reports none', async () => {
    const { service } = build({ tokensIn: 0, tokensOut: 0 }, 0)
    const result = await service.embed(['hello world', 'hello world'])
    expect(result.usage.tokensIn).toBe(4)
  })
})
