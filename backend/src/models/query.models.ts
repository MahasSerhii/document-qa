import type { AnswerOutcome, RetrievalMode } from '../constants/api.enums'
import type { Citation, Usage } from '../api/responses/chat.response'

interface QueryCore {
  id: string
  question: string
  mode: RetrievalMode
  answer: string
  outcome: AnswerOutcome
  citations: Citation[]
}

export interface QueryRow extends QueryCore {
  retrieved_chunk_ids: string[]
  retrieved_scores: number[]
  tokens_in: number
  tokens_out: number
  cost_usd: number
  latency_ms: number
  model: string
  created_at: Date
}

export interface ChunkRow {
  id: string
  document_id: string
  content: string
  page: number | null
}

export interface NewQuery extends QueryCore {
  ownerId: string
  chunkIds: string[]
  scores: number[]
  usage: Usage
}
