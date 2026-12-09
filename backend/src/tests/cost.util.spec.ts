import { MAX_AUDIO_SECONDS } from '../constants/api.constants'

import type { AppConfig } from '../config/env.schema'
import { UsageKind } from '../models/llm.models'
import { estimateCostUsd } from '../utils/cost.util'

const config = {
  LLM_PRICE_INPUT_PER_MTOK: 2,
  LLM_PRICE_OUTPUT_PER_MTOK: 10,
  LLM_PRICE_EMBED_PER_MTOK: 0.5,
  LLM_PRICE_TRANSCRIBE_PER_MINUTE: 0.006,
} as AppConfig

describe('estimateCostUsd', () => {
  it('prices chat by input and output tokens per million', () => {
    expect(
      estimateCostUsd(UsageKind.Chat, { tokensIn: 1_000_000, tokensOut: 100_000 }, config),
    ).toBe(3)
  })

  it('prices embeddings by input tokens only', () => {
    expect(
      estimateCostUsd(UsageKind.Embedding, { tokensIn: 2_000_000, tokensOut: 5 }, config),
    ).toBe(1)
  })

  it('prices transcription by the maximum clip length', () => {
    expect(
      estimateCostUsd(UsageKind.Transcription, { tokensIn: 0, tokensOut: 0 }, config),
    ).toBeCloseTo((0.006 * MAX_AUDIO_SECONDS) / 60)
  })

  it('is free when nothing was used', () => {
    expect(estimateCostUsd(UsageKind.Chat, { tokensIn: 0, tokensOut: 0 }, config)).toBe(0)
  })
})
