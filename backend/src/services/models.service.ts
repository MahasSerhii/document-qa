import { Inject, Injectable } from '@nestjs/common'
import { LlmProviderId } from '../constants/api.enums'
import type { ModelOptions, ProviderOption } from '../api/responses/model-options.response'
import { z } from 'zod'

import { APP_CONFIG } from '../config/config'
import { LlmProviderName } from '../config/env.schema'
import type { AppConfig } from '../config/env.schema'

import { OLLAMA_PRESET, PROVIDER_PRESETS } from '../utils/model-catalog'
import type { ProviderPreset } from '../utils/model-catalog'

const OLLAMA_TAGS_PATH = '/api/tags'
const OLLAMA_API_SUFFIX = /\/v1\/?$/
const OLLAMA_TIMEOUT_MS = 2000
const LOCAL_MODELS_CACHE_MS = 15000

const OllamaTagsSchema = z.object({ models: z.array(z.object({ name: z.string() })) })

const toOption = (
  id: LlmProviderId,
  preset: ProviderPreset,
  available: boolean,
  models = preset.models,
): ProviderOption => ({
  id,
  label: preset.label,
  requiresKey: preset.requiresKey,
  usesBaseUrl: preset.usesBaseUrl,
  available,
  models,
  defaultModel: preset.defaultModel,
})

@Injectable()
export class ModelsService {
  private cache: { at: number; models: string[] } | null = null

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async options(): Promise<ModelOptions> {
    const ollamaModels = await this.localModels()
    return {
      searchOffline: this.config.LLM_PROVIDER === LlmProviderName.Fake,
      providers: [
        this.serverOption(),
        toOption(LlmProviderId.Ollama, OLLAMA_PRESET, ollamaModels.length > 0, ollamaModels),
        toOption(LlmProviderId.OpenAi, PROVIDER_PRESETS[LlmProviderId.OpenAi], true),
        toOption(LlmProviderId.Anthropic, PROVIDER_PRESETS[LlmProviderId.Anthropic], true),
        toOption(LlmProviderId.Custom, PROVIDER_PRESETS[LlmProviderId.Custom], true),
      ],
    }
  }

  private serverOption(): ProviderOption {
    const offline = this.config.LLM_PROVIDER === LlmProviderName.Fake
    const base = PROVIDER_PRESETS[LlmProviderId.Server]
    const label = offline
      ? 'Offline demo (no model)'
      : `${base.label}: ${this.config.LLM_CHAT_MODEL}`
    const defaultModel = offline ? '' : this.config.LLM_CHAT_MODEL
    return toOption(LlmProviderId.Server, { ...base, label, defaultModel }, true)
  }

  private async localModels(): Promise<string[]> {
    if (!this.config.OLLAMA_BASE_URL) return []
    const now = Date.now()
    if (this.cache && now - this.cache.at < LOCAL_MODELS_CACHE_MS) return this.cache.models
    const models = await this.fetchLocalModels()
    this.cache = { at: now, models }
    return models
  }

  private async fetchLocalModels(): Promise<string[]> {
    const root = this.config.OLLAMA_BASE_URL.replace(OLLAMA_API_SUFFIX, '')
    try {
      const response = await fetch(`${root}${OLLAMA_TAGS_PATH}`, {
        signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
      })
      const parsed = OllamaTagsSchema.safeParse(await response.json())
      return parsed.success ? parsed.data.models.map((model) => model.name) : []
    } catch {
      return []
    }
  }
}
