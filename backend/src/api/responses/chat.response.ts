import { HISTORY_MAX_TURNS } from '../../constants/chat.constants'
import { StreamEventType } from '../../constants/api.enums'
import { z } from 'zod'

import { AnswerOutcomeSchema, ErrorCodeSchema, RetrievalModeSchema } from './enums.response'

const CitationSchema = z
  .object({
    index: z.number().int().positive(),
    chunkId: z.string(),
    documentId: z.string(),
    documentTitle: z.string(),
    page: z.number().int().nullable(),
    quote: z.string(),
  })
  .meta({ id: 'Citation' })

const UsageSchema = z
  .object({
    tokensIn: z.number().int().nonnegative(),
    tokensOut: z.number().int().nonnegative(),
    costUsd: z.number().nonnegative(),
    latencyMs: z.number().nonnegative(),
    model: z.string(),
  })
  .meta({ id: 'Usage' })

const RetrievalInfoSchema = z
  .object({ mode: RetrievalModeSchema, passages: z.number().int().nonnegative() })
  .meta({ id: 'RetrievalInfo' })

const ANSWER_FIELDS = {
  answer: z.string(),
  outcome: AnswerOutcomeSchema,
  citations: z.array(CitationSchema),
}

export const SessionTurnSchema = z
  .object({
    question: z.string(),
    ...ANSWER_FIELDS,
  })
  .meta({ id: 'SessionTurn' })

export const ChatHistorySchema = z
  .object({ turns: z.array(SessionTurnSchema).max(HISTORY_MAX_TURNS) })
  .meta({ id: 'ChatHistory' })

export const StreamEventSchema = z
  .discriminatedUnion('type', [
    z.object({ type: z.literal(StreamEventType.Meta), queryId: z.string() }),
    z.object({ type: z.literal(StreamEventType.Delta), text: z.string() }),
    z.object({ type: z.literal(StreamEventType.Citations), citations: z.array(CitationSchema) }),
    z.object({
      type: z.literal(StreamEventType.Done),
      outcome: AnswerOutcomeSchema,
      usage: UsageSchema,
      retrieval: RetrievalInfoSchema.nullish(),
    }),
    z.object({
      type: z.literal(StreamEventType.Error),
      message: z.string(),
      code: ErrorCodeSchema.optional(),
    }),
  ])
  .meta({ id: 'StreamEvent' })

const RetrievedChunkSchema = z
  .object({
    chunkId: z.string(),
    documentId: z.string(),
    content: z.string(),
    page: z.number().int().nullable(),
    score: z.number(),
  })
  .meta({ id: 'RetrievedChunk' })

export const QueryDtoSchema = z
  .object({
    id: z.string(),
    question: z.string(),
    mode: RetrievalModeSchema,
    ...ANSWER_FIELDS,
    retrievedChunks: z.array(RetrievedChunkSchema),
    usage: UsageSchema,
    createdAt: z.string(),
  })
  .meta({ id: 'QueryDto' })

export type Citation = z.infer<typeof CitationSchema>
export type Usage = z.infer<typeof UsageSchema>
export type SessionTurn = z.infer<typeof SessionTurnSchema>
export type ChatHistory = z.infer<typeof ChatHistorySchema>
export type StreamEvent = z.infer<typeof StreamEventSchema>
export type RetrievedChunk = z.infer<typeof RetrievedChunkSchema>
export type QueryDto = z.infer<typeof QueryDtoSchema>
