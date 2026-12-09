import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

import { Inject, Injectable } from '@nestjs/common'
import { AnswerOutcome, ErrorCode, StreamEventType } from '../constants/api.enums'
import type { ChatRequest } from '../api/requests/chat.request'
import type { SessionTurn, StreamEvent, Usage } from '../api/responses/chat.response'

import { AppException } from '../exceptions'
import { AppLogger } from './app-logger.service'
import { elapsedMs, nowMs } from '../utils/time.util'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { maskPii } from '../utils/pii-masker'
import { ChatModelResolver } from './chat-model.resolver'
import { LlmService } from './llm.service'
import { RetrievalService } from './retrieval.service'
import type { Candidate, RetrievalResult } from '../models/retrieval.models'
import type { ChatSession, ModelOutcome, Turn } from '../models/chat.models'

import { ChatHistoryService, toMessages } from './chat-history.service'
import { resolveCitations } from '../utils/citation.builder'
import {
  fitPrompt,
  latestMessages,
  NOT_FOUND_SENTINEL,
  searchQuery,
  withoutRepeatedQuestion,
} from '../utils/prompt.builder'
import { QueriesRepository } from '../repositories/queries.repository'
import { SentinelGate } from '../utils/sentinel-gate'
import { detectSmallTalk } from '../utils/small-talk.detector'
import { smallTalkReply } from '../utils/small-talk.replies'
import type { SmallTalkKind } from '../models/small-talk.types'

const NOT_FOUND_ANSWER = "I don't know based on these documents."
const STREAM_FAILURE = 'The answer could not be completed'
const SMALL_TALK_WORD_DELAY_MS = 25
const SMALL_TALK_MODEL = 'built-in'
const WORD_WITH_SPACE = /\S+\s*/g
const NO_RETRIEVAL: RetrievalResult = {
  candidates: [],
  topRelevance: 0,
  embeddingTokens: 0,
  embeddingCostUsd: 0,
}

const newTurn = (turn: Omit<Turn, 'queryId'>): Turn => ({ queryId: randomUUID(), ...turn })

@Injectable()
export class ChatService {
  constructor(
    private readonly retrieval: RetrievalService,
    private readonly llm: LlmService,
    private readonly resolver: ChatModelResolver,
    private readonly queries: QueriesRepository,
    private readonly history: ChatHistoryService,
    private readonly logger: AppLogger,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async ask(
    request: ChatRequest,
    signal: AbortSignal,
    ownerId: string,
    apiKey?: string,
  ): Promise<ChatSession> {
    const startedAt = nowMs()
    const smallTalk = detectSmallTalk(request.question)
    if (smallTalk) return this.chat({ request, ownerId, startedAt }, smallTalk, signal)
    const own = this.resolver.resolve(request.model, apiKey)
    if (!own) await this.llm.assertAvailable()
    const history = await this.contextFor(request, ownerId)
    const retrieved = await this.retrieval.retrieve(
      searchQuery(request.question, history),
      request.mode,
      ownerId,
    )
    const turn = newTurn({
      request,
      ownerId,
      retrieved,
      startedAt,
      model: own?.model ?? this.llm.chatModel,
    })
    const { queryId } = turn

    if (retrieved.topRelevance === 0) {
      return { queryId, events: this.refuse(turn) }
    }
    const { prompt } = fitPrompt(
      {
        question: request.question,
        candidates: retrieved.candidates,
        maskText: (text) => this.maskForModel(text),
        language: request.language,
        history: withoutRepeatedQuestion(history, request.question),
      },
      this.config.MAX_PROMPT_TOKENS,
    )
    const stream = await this.llm.streamChat(prompt, signal, own)
    return { queryId, events: this.answer(turn, stream) }
  }

  private chat(
    turnInput: Omit<Turn, 'queryId' | 'retrieved' | 'model'>,
    kind: SmallTalkKind,
    signal: AbortSignal,
  ): ChatSession {
    const { request } = turnInput
    const turn = newTurn({ ...turnInput, retrieved: NO_RETRIEVAL, model: SMALL_TALK_MODEL })
    const reply = smallTalkReply(kind, request.language)
    return { queryId: turn.queryId, events: this.smallTalk(turn, reply, signal) }
  }

  private async *smallTalk(
    turn: Turn,
    reply: string,
    signal: AbortSignal,
  ): AsyncGenerator<StreamEvent> {
    yield { type: StreamEventType.Meta, queryId: turn.queryId }
    for (const word of reply.match(WORD_WITH_SPACE) ?? []) {
      if (signal.aborted) return
      yield { type: StreamEventType.Delta, text: word }
      await sleep(SMALL_TALK_WORD_DELAY_MS)
    }
    const usage = this.usageOf(
      turn.retrieved,
      { tokensIn: 0, tokensOut: 0, costUsd: 0 },
      turn.startedAt,
      turn.model,
    )
    yield* this.finish(turn, {
      answer: reply,
      outcome: AnswerOutcome.Answered,
      citations: [],
      usage,
    })
  }

  private async *refuse(turn: Turn): AsyncGenerator<StreamEvent> {
    const { queryId, retrieved, startedAt, model } = turn
    yield { type: StreamEventType.Meta, queryId }
    const usage = this.usageOf(
      retrieved,
      { tokensIn: 0, tokensOut: 0, costUsd: 0 },
      startedAt,
      model,
    )
    yield* this.finish(turn, {
      answer: NOT_FOUND_ANSWER,
      outcome: AnswerOutcome.Refused,
      citations: [],
      usage,
    })
  }

  private async *answer(
    turn: Turn,
    stream: Awaited<ReturnType<LlmService['streamChat']>>,
  ): AsyncGenerator<StreamEvent> {
    const { queryId, retrieved, startedAt, model } = turn
    yield { type: StreamEventType.Meta, queryId }
    try {
      const gate = new SentinelGate(NOT_FOUND_SENTINEL)
      let text = ''
      for await (const piece of stream.textStream) {
        const visible = gate.push(piece)
        if (!visible) continue
        text += visible
        yield { type: StreamEventType.Delta, text: visible }
      }
      const tail = gate.finish()
      if (tail.remaining) {
        text += tail.remaining
        yield { type: StreamEventType.Delta, text: tail.remaining }
      }
      const metered = await stream.finish()
      const usage = this.usageOf(
        retrieved,
        { ...metered.usage, costUsd: metered.costUsd },
        startedAt,
        model,
      )
      yield* this.finish(turn, this.outcomeOf(tail.isSentinel, text, retrieved.candidates, usage))
    } catch (error) {
      const message = error instanceof AppException ? error.message : STREAM_FAILURE
      this.logger.error(`Chat stream failed: ${error instanceof Error ? error.message : message}`)
      const code = error instanceof AppException ? error.code : ErrorCode.Internal
      yield { type: StreamEventType.Error, message, code }
    }
  }

  private outcomeOf(
    refused: boolean,
    text: string,
    candidates: Candidate[],
    usage: Usage,
  ): ModelOutcome {
    if (refused)
      return { answer: NOT_FOUND_ANSWER, outcome: AnswerOutcome.Refused, citations: [], usage }
    const citations = resolveCitations(text, candidates)
    if (citations.length === 0)
      return { answer: NOT_FOUND_ANSWER, outcome: AnswerOutcome.Refused, citations: [], usage }
    return { answer: text, outcome: AnswerOutcome.Answered, citations, usage }
  }

  private async contextFor(request: ChatRequest, ownerId: string) {
    if (request.replaceLast) await this.history.dropLast(ownerId)
    return latestMessages(
      toMessages(await this.history.load(ownerId)),
      this.config.CONTEXT_MESSAGES,
    )
  }

  private async *finish(turn: Turn, result: ModelOutcome): AsyncGenerator<StreamEvent> {
    const { queryId, request, retrieved } = turn
    const record: SessionTurn = {
      question: request.question,
      answer: result.answer,
      outcome: result.outcome,
      citations: result.citations,
    }
    await this.queries.insert({
      ...record,
      id: queryId,
      ownerId: turn.ownerId,
      mode: request.mode,
      chunkIds: retrieved.candidates.map((candidate) => candidate.chunkId),
      scores: retrieved.candidates.map((candidate) => candidate.fusedScore),
      usage: result.usage,
    })
    this.logger.event('chat_answered', {
      queryId,
      outcome: result.outcome,
      model: result.usage.model,
      tokensIn: result.usage.tokensIn,
      tokensOut: result.usage.tokensOut,
      costUsd: result.usage.costUsd,
      latencyMs: result.usage.latencyMs,
    })
    await this.history.append(turn.ownerId, record)
    yield { type: StreamEventType.Citations, citations: result.citations }
    yield {
      type: StreamEventType.Done,
      outcome: result.outcome,
      usage: result.usage,
      retrieval:
        retrieved === NO_RETRIEVAL
          ? null
          : { mode: request.mode, passages: retrieved.candidates.length },
    }
  }

  private usageOf(
    retrieved: RetrievalResult,
    chat: { tokensIn: number; tokensOut: number; costUsd: number },
    startedAt: number,
    model: string,
  ): Usage {
    return {
      tokensIn: retrieved.embeddingTokens + chat.tokensIn,
      tokensOut: chat.tokensOut,
      costUsd: retrieved.embeddingCostUsd + chat.costUsd,
      latencyMs: elapsedMs(startedAt),
      model,
    }
  }

  private maskForModel(text: string): string {
    return this.config.PII_MASKING_ENABLED ? maskPii(text).text : text
  }
}
