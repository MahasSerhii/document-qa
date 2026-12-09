import { MAX_AUDIO_SECONDS } from '../constants/api.constants'
import { TOKENS_PER_MILLION } from '../constants/chat.constants'

import type { AppConfig } from '../config/env.schema'

import { UsageKind } from '../models/llm.models'
import type { TokenUsage } from '../models/llm.models'

const SECONDS_PER_MINUTE = 60

export const estimateCostUsd = (kind: UsageKind, usage: TokenUsage, config: AppConfig): number => {
  switch (kind) {
    case UsageKind.Chat:
      return (
        (usage.tokensIn * config.LLM_PRICE_INPUT_PER_MTOK +
          usage.tokensOut * config.LLM_PRICE_OUTPUT_PER_MTOK) /
        TOKENS_PER_MILLION
      )
    case UsageKind.Embedding:
      return (usage.tokensIn * config.LLM_PRICE_EMBED_PER_MTOK) / TOKENS_PER_MILLION
    case UsageKind.Transcription:
      return (config.LLM_PRICE_TRANSCRIBE_PER_MINUTE * MAX_AUDIO_SECONDS) / SECONDS_PER_MINUTE
  }
}
