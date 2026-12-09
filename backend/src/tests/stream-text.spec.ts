import type { LanguageModel } from 'ai'

import { streamWithModel } from '../utils/stream-text'

const streamTextMock = vi.hoisted(() => vi.fn())
vi.mock('ai', () => ({ streamText: streamTextMock }))

const model = {} as LanguageModel
const prompt = { system: 'rules', user: 'question' }

describe('streamWithModel', () => {
  it('calls the model deterministically with the prompt and abort signal', () => {
    const signal = new AbortController().signal
    streamTextMock.mockReturnValue({
      textStream: (async function* () {})(),
      usage: Promise.resolve({}),
    })
    streamWithModel(model, prompt, signal)
    expect(streamTextMock).toHaveBeenCalledWith({
      model,
      system: 'rules',
      prompt: 'question',
      temperature: 0,
      abortSignal: signal,
    })
  })

  it('reports token usage, defaulting missing counts to zero', async () => {
    streamTextMock.mockReturnValue({
      textStream: (async function* () {})(),
      usage: Promise.resolve({ inputTokens: 12, outputTokens: undefined }),
    })
    const stream = streamWithModel(model, prompt, new AbortController().signal)
    expect(await stream.usage()).toEqual({ tokensIn: 12, tokensOut: 0 })
  })
})
