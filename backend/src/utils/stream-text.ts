import { streamText } from 'ai'
import type { LanguageModel } from 'ai'

import type { ChatPrompt, ChatStream } from '../models/llm.models'

export const streamWithModel = (
  model: LanguageModel,
  prompt: ChatPrompt,
  signal: AbortSignal,
): ChatStream => {
  const result = streamText({
    model,
    system: prompt.system,
    prompt: prompt.user,
    temperature: 0,
    abortSignal: signal,
  })
  return {
    textStream: result.textStream,
    usage: async () => {
      const usage = await result.usage
      return { tokensIn: usage.inputTokens ?? 0, tokensOut: usage.outputTokens ?? 0 }
    },
  }
}
