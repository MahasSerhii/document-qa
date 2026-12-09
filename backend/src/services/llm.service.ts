import { Inject, Injectable } from '@nestjs/common'

import { AppLogger } from './app-logger.service'
import { BudgetExceededException, LlmDisabledException, LlmFailedException } from '../exceptions'
import { elapsedMs, nowMs } from '../utils/time.util'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'

import type { ResolvedChat } from './chat-model.resolver'
import { estimateCostUsd } from '../utils/cost.util'
import { LlmProvider, UsageKind } from '../models/llm.models'
import type {
  ChatPrompt,
  ChatStream,
  EmbedResult,
  TokenUsage,
  TranscribeInput,
} from '../models/llm.models'
import { UsageRepository } from '../repositories/usage.repository'
import { countPromptTokens, countTexts, countTokens } from '../utils/token-counter'

export interface MeteredResult<Value> {
  value: Value
  usage: TokenUsage
  costUsd: number
}

const GENERIC_FAILURE = 'The AI provider failed. Try again.'

@Injectable()
export class LlmService {
  constructor(
    private readonly provider: LlmProvider,
    private readonly usageRepository: UsageRepository,
    private readonly logger: AppLogger,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  get chatModel(): string {
    return this.config.LLM_CHAT_MODEL
  }

  private assertNotDisabled(): void {
    if (this.config.LLM_KILL_SWITCH) throw new LlmDisabledException()
  }

  async assertAvailable(): Promise<void> {
    this.assertNotDisabled()
    const spent = await this.usageRepository.monthToDateCostUsd()
    if (spent >= this.config.MONTHLY_BUDGET_USD) throw new BudgetExceededException()
  }

  async embed(texts: string[]): Promise<MeteredResult<number[][]>> {
    await this.assertAvailable()
    const startedAt = nowMs()
    const result = await this.guard<EmbedResult>(() => this.provider.embed(texts))
    const usage = { tokensIn: result.tokens > 0 ? result.tokens : countTexts(texts), tokensOut: 0 }
    const costUsd = await this.meter(
      UsageKind.Embedding,
      this.config.LLM_EMBEDDING_MODEL,
      usage,
      startedAt,
    )
    return { value: result.vectors, usage, costUsd }
  }

  async streamChat(prompt: ChatPrompt, signal: AbortSignal, own: ResolvedChat | null = null) {
    if (own) this.assertNotDisabled()
    else await this.assertAvailable()
    const startedAt = nowMs()
    const model = own?.model ?? this.config.LLM_CHAT_MODEL
    const stream: ChatStream = own
      ? own.stream(prompt, signal)
      : this.provider.streamChat(prompt, signal)
    let written = ''
    const textStream = (async function* () {
      for await (const piece of stream.textStream) {
        written += piece
        yield piece
      }
    })()
    const finish = async (): Promise<MeteredResult<null>> => {
      const reported = await this.guard<TokenUsage>(() => stream.usage(), Boolean(own))
      const usage = this.withEstimate(reported, prompt, written)
      const costUsd = own ? 0 : await this.meter(UsageKind.Chat, model, usage, startedAt)
      return { value: null, usage, costUsd }
    }
    return { textStream, finish, model }
  }

  private withEstimate(reported: TokenUsage, prompt: ChatPrompt, written: string): TokenUsage {
    if (reported.tokensIn > 0 || reported.tokensOut > 0) return reported
    return { tokensIn: countPromptTokens(prompt), tokensOut: countTokens(written) }
  }

  async transcribe(input: TranscribeInput): Promise<string> {
    await this.assertAvailable()
    const startedAt = nowMs()
    const text = await this.guard<string>(() => this.provider.transcribe(input))
    await this.meter(
      UsageKind.Transcription,
      this.config.LLM_TRANSCRIPTION_MODEL,
      { tokensIn: 0, tokensOut: 0 },
      startedAt,
    )
    return text
  }

  private async guard<Result>(call: () => Promise<Result>, showReason = false): Promise<Result> {
    try {
      return await call()
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'LLM call failed'
      this.logger.error(`LLM call failed: ${reason}`)
      throw new LlmFailedException(showReason ? reason : GENERIC_FAILURE)
    }
  }

  private async meter(
    kind: UsageKind,
    model: string,
    usage: TokenUsage,
    startedAt: number,
  ): Promise<number> {
    const costUsd = estimateCostUsd(kind, usage, this.config)
    const latencyMs = elapsedMs(startedAt)
    await this.usageRepository.record({ kind, model, ...usage, costUsd, latencyMs })
    this.logger.event('llm_call', { kind, model, ...usage, costUsd, latencyMs })
    return costUsd
  }
}
