import { createAnthropic } from '@ai-sdk/anthropic'
import { createOpenAI } from '@ai-sdk/openai'
import { Inject, Injectable } from '@nestjs/common'
import { LlmProviderId } from '../constants/api.enums'
import type { ModelSelection } from '../api/requests/model-selection.request'
import type { LanguageModel } from 'ai'

import { LlmFailedException, ValidationFailedException } from '../exceptions'
import { guardedFetch } from '../utils/guarded-fetch'
import { assertPublicUrl } from '../utils/safe-fetch'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'

import { PROVIDER_PRESETS } from '../utils/model-catalog'
import type { ChatPrompt, ChatStream } from '../models/llm.models'
import { streamWithModel } from '../utils/stream-text'

const OLLAMA_PLACEHOLDER_KEY = 'ollama'
const REQUIRED_MESSAGE = 'validation.required'

export interface ResolvedChat {
  model: string
  stream: (prompt: ChatPrompt, signal: AbortSignal) => ChatStream
}

const requireField = (value: string | undefined, path: string, message: string): string => {
  if (!value) throw new ValidationFailedException([{ path, message }])
  return value
}

const requireApiKey = (apiKey: string | undefined): string =>
  requireField(apiKey, 'apiKey', 'validation.apiKeyRequired')

interface ModelTarget {
  selection: ModelSelection
  model: string
  apiKey: string | undefined
}

@Injectable()
export class ChatModelResolver {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  resolve(selection: ModelSelection | undefined, apiKey: string | undefined): ResolvedChat | null {
    if (!selection || selection.provider === LlmProviderId.Server) return null
    const model = requireField(
      selection.model || this.defaultModelOf(selection.provider),
      'model',
      REQUIRED_MESSAGE,
    )
    const languageModel = this.languageModelOf({ selection, model, apiKey })
    return {
      model,
      stream: (prompt, signal) => streamWithModel(languageModel, prompt, signal),
    }
  }

  private defaultModelOf(provider: LlmProviderId): string {
    return provider === LlmProviderId.Ollama ? '' : PROVIDER_PRESETS[provider].defaultModel
  }

  private languageModelOf(target: ModelTarget): LanguageModel {
    const { selection, model, apiKey } = target
    switch (selection.provider) {
      case LlmProviderId.Ollama:
        return this.ollama(model)
      case LlmProviderId.Anthropic:
        return createAnthropic({
          apiKey: requireApiKey(apiKey),
        })(model)
      case LlmProviderId.OpenAi:
        return createOpenAI({
          apiKey: requireApiKey(apiKey),
        }).chat(model)
      case LlmProviderId.Custom:
        return this.custom(target)
      case LlmProviderId.Server:
        throw new LlmFailedException('The server default needs no override')
    }
  }

  private ollama(model: string): LanguageModel {
    if (!this.config.OLLAMA_BASE_URL)
      throw new LlmFailedException('Local models are not set up (OLLAMA_BASE_URL is empty)')
    return createOpenAI({
      apiKey: OLLAMA_PLACEHOLDER_KEY,
      baseURL: this.config.OLLAMA_BASE_URL,
    }).chat(model)
  }

  private custom({ selection, model, apiKey }: ModelTarget): LanguageModel {
    const baseUrl = requireField(selection.baseUrl, 'baseUrl', REQUIRED_MESSAGE)
    assertPublicUrl(new URL(baseUrl))
    return createOpenAI({
      apiKey: requireApiKey(apiKey),
      baseURL: baseUrl,
      fetch: guardedFetch,
    }).chat(model)
  }
}
