import { LlmFailedException } from '../exceptions'
import type { AppConfig } from '../config/env.schema'

import { OpenAiProvider } from './openai.provider'

const OLLAMA_PLACEHOLDER_KEY = 'ollama'

export class OllamaProvider extends OpenAiProvider {
  constructor(config: AppConfig) {
    super(config, {
      apiKey: config.LLM_API_KEY || OLLAMA_PLACEHOLDER_KEY,
      baseURL: config.LLM_BASE_URL,
    })
  }

  override async transcribe(): Promise<string> {
    throw new LlmFailedException(
      'Server-side transcription is not available with Ollama; use the browser dictation engine.',
    )
  }
}
