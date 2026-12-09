import { ErrorCode, StreamEventType, RetrievalMode } from '@generated/constants/api.enums'
import type { ChatRequest } from '@generated/api/requests/chat.request'
import type { SessionTurn, StreamEvent } from '@generated/openapi'

import { ApiError } from '@requests/api-error'
import {
  ChatActionType,
  ChatStatus,
  type ChatState,
  type ChatThreadState,
  type ChatTurn,
} from '@app-types/chat.types'

export type ChatAction =
  | { type: ChatActionType.Start; request: ChatRequest; replaceLast: boolean }
  | { type: ChatActionType.Event; event: StreamEvent }
  | { type: ChatActionType.Fail; error: Error }
  | { type: ChatActionType.Stop }
  | { type: ChatActionType.Ended }
  | { type: ChatActionType.Restore; turns: SessionTurn[] }
  | { type: ChatActionType.Reset }

export const INITIAL_ANSWER: ChatState = {
  status: ChatStatus.Idle,
  answer: '',
  citations: [],
  outcome: null,
  usage: null,
  retrieval: null,
  error: null,
}

export const INITIAL_CHAT_STATE: ChatThreadState = { turns: [] }

const applyEvent = (state: ChatState, event: StreamEvent): ChatState => {
  switch (event.type) {
    case StreamEventType.Delta:
      return { ...state, answer: state.answer + event.text }
    case StreamEventType.Citations:
      return { ...state, citations: event.citations }
    case StreamEventType.Done:
      return {
        ...state,
        status: ChatStatus.Done,
        outcome: event.outcome,
        usage: event.usage,
        retrieval: event.retrieval ?? null,
      }
    case StreamEventType.Error:
      return {
        ...state,
        status: ChatStatus.Failed,
        error: new ApiError({ code: event.code ?? ErrorCode.Internal, message: event.message }),
      }
    default:
      return state
  }
}

const HTTP_OK = 200

const endedWithoutResult = (): ApiError =>
  new ApiError({
    code: null,
    message: 'The reply ended without a final event',
    status: HTTP_OK,
  })

const updateLast = (
  state: ChatThreadState,
  change: (answer: ChatState) => ChatState,
): ChatThreadState => {
  const last = state.turns.at(-1)
  if (!last) return state
  const updated: ChatTurn = { ...last, answer: change(last.answer) }
  return { turns: [...state.turns.slice(0, -1), updated] }
}

const startTurn = (state: ChatThreadState, request: ChatRequest, replaceLast: boolean) => {
  const kept = replaceLast ? state.turns.slice(0, -1) : state.turns
  const id = (state.turns.at(-1)?.id ?? 0) + 1
  const turn: ChatTurn = {
    id,
    question: request.question,
    mode: request.mode,
    answer: { ...INITIAL_ANSWER, status: ChatStatus.Streaming },
  }
  return { turns: [...kept, turn] }
}

const restoredTurns = (saved: SessionTurn[]): ChatTurn[] =>
  saved.map((turn, position) => ({
    id: position + 1,
    question: turn.question,
    mode: RetrievalMode.Hybrid,
    answer: {
      ...INITIAL_ANSWER,
      status: ChatStatus.Done,
      answer: turn.answer,
      citations: turn.citations,
      outcome: turn.outcome,
    },
  }))

export const chatReducer = (state: ChatThreadState, action: ChatAction): ChatThreadState => {
  switch (action.type) {
    case ChatActionType.Start:
      return startTurn(state, action.request, action.replaceLast)
    case ChatActionType.Event:
      return updateLast(state, (answer) => applyEvent(answer, action.event))
    case ChatActionType.Fail:
      return updateLast(state, (answer) => ({
        ...answer,
        status: ChatStatus.Failed,
        error: action.error,
      }))
    case ChatActionType.Stop:
      return updateLast(state, (answer) =>
        answer.status === ChatStatus.Streaming ? { ...answer, status: ChatStatus.Stopped } : answer,
      )
    case ChatActionType.Ended:
      return updateLast(state, (answer) =>
        answer.status === ChatStatus.Streaming
          ? { ...answer, status: ChatStatus.Failed, error: endedWithoutResult() }
          : answer,
      )
    case ChatActionType.Restore:
      return state.turns.length > 0 ? state : { turns: restoredTurns(action.turns) }
    case ChatActionType.Reset:
      return INITIAL_CHAT_STATE
  }
}
