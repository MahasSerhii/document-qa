import { createOpenAI } from '@ai-sdk/openai'
import type { OpenAIProvider } from '@ai-sdk/openai'
import { embedMany, experimental_transcribe as transcribeAudio } from 'ai'

import type { AppConfig } from '../config/env.schema'

import { LlmProvider } from '../models/llm.models'
import { streamWithModel } from '../utils/stream-text'
import type { ChatPrompt, ChatStream, EmbedResult, TranscribeInput } from '../models/llm.models'

export interface OpenAiClientOptions {
  apiKey: string
  baseURL?: string
}

export class OpenAiProvider extends LlmProvider {
  protected readonly client: OpenAIProvider

  constructor(
    protected readonly config: AppConfig,
    options: OpenAiClientOptions = { apiKey: config.LLM_API_KEY },
  ) {
    super()
    this.client = createOpenAI(options)
  }

  async embed(texts: string[]): Promise<EmbedResult> {
    const result = await embedMany({
      model: this.client.embedding(this.config.LLM_EMBEDDING_MODEL),
      values: texts,
    })
    return {
      vectors: result.embeddings,
      tokens: Number.isFinite(result.usage.tokens) ? result.usage.tokens : 0,
    }
  }

  streamChat(prompt: ChatPrompt, signal: AbortSignal): ChatStream {
    return streamWithModel(this.client.chat(this.config.LLM_CHAT_MODEL), prompt, signal)
  }

  async transcribe({ audio, language }: TranscribeInput): Promise<string> {
    const result = await transcribeAudio({
      model: this.client.transcription(this.config.LLM_TRANSCRIPTION_MODEL),
      audio,
      providerOptions: { openai: { language } },
    })
    return result.text
  }
}
