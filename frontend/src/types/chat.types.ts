import type { RetrievalMode } from '@generated/constants/api.enums'
import type { AnswerOutcome, Citation, RetrievalInfo, Usage } from '@generated/openapi'

export enum ChatStatus {
  Idle = 'idle',
  Streaming = 'streaming',
  Done = 'done',
  Stopped = 'stopped',
  Failed = 'failed',
}

export interface ChatState {
  status: ChatStatus
  answer: string
  citations: Citation[]
  outcome: AnswerOutcome | null
  usage: Usage | null
  retrieval: RetrievalInfo | null
  error: Error | null
}

export interface ChatTurn {
  id: number
  question: string
  mode: RetrievalMode
  answer: ChatState
}

export interface ChatThreadState {
  turns: ChatTurn[]
}

export enum ChatActionType {
  Start = 'start',
  Event = 'event',
  Fail = 'fail',
  Stop = 'stop',
  Ended = 'ended',
  Restore = 'restore',
  Reset = 'reset',
}
