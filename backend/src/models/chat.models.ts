import type { AnswerOutcome } from '../constants/api.enums'
import type { ChatRole } from '../constants/enums.constants'
import type { ChatRequest } from '../api/requests/chat.request'
import type { Citation, StreamEvent, Usage } from '../api/responses/chat.response'

import type { RetrievalResult } from './retrieval.models'

export interface ChatMessage {
  role: ChatRole
  content: string
}

export interface ChatSession {
  queryId: string
  events: AsyncGenerator<StreamEvent>
}

export interface Turn {
  queryId: string
  request: ChatRequest
  ownerId: string
  retrieved: RetrievalResult
  startedAt: number
  model: string
}

export interface ModelOutcome {
  answer: string
  outcome: AnswerOutcome
  citations: Citation[]
  usage: Usage
}
