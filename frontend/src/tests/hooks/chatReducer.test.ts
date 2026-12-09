import {
  AnswerOutcome,
  Locale,
  RetrievalMode,
  StreamEventType,
} from '@generated/constants/api.enums'

import { ChatActionType, ChatStatus } from '@app-types/chat.types'
import { ApiError } from '@requests/api-error'
import { chatReducer, INITIAL_CHAT_STATE } from '@hooks/chatReducer'

const usage = { tokensIn: 1, tokensOut: 2, costUsd: 0, latencyMs: 3, model: 'fake' }

describe('chatReducer done event', () => {
  it('keeps the retrieval mode and passage count of the answer', () => {
    const started = chatReducer(INITIAL_CHAT_STATE, {
      type: ChatActionType.Start,
      request: {
        question: 'Q',
        mode: RetrievalMode.Vector,
        language: Locale.En,
        replaceLast: false,
      },
      replaceLast: false,
    })
    const finished = chatReducer(started, {
      type: ChatActionType.Event,
      event: {
        type: StreamEventType.Done,
        outcome: AnswerOutcome.Answered,
        usage,
        retrieval: { mode: RetrievalMode.Vector, passages: 5 },
      },
    })
    expect(finished.turns[0]?.answer.retrieval).toEqual({ mode: RetrievalMode.Vector, passages: 5 })
    expect(finished.turns[0]?.mode).toBe(RetrievalMode.Vector)
  })
})

describe('chatReducer ended event', () => {
  const started = chatReducer(INITIAL_CHAT_STATE, {
    type: ChatActionType.Start,
    request: {
      question: 'Q',
      mode: RetrievalMode.Hybrid,
      language: Locale.En,
      replaceLast: false,
    },
    replaceLast: false,
  })

  it('fails a reply whose stream ended without a final event', () => {
    const ended = chatReducer(started, { type: ChatActionType.Ended })
    expect(ended.turns[0]?.answer.status).toBe(ChatStatus.Failed)
    expect(ended.turns[0]?.answer.error).toBeInstanceOf(ApiError)
  })

  it('leaves a finished reply alone', () => {
    const done = chatReducer(started, {
      type: ChatActionType.Event,
      event: { type: StreamEventType.Done, outcome: AnswerOutcome.Answered, usage },
    })
    expect(chatReducer(done, { type: ChatActionType.Ended })).toEqual(done)
    expect(done.turns[0]?.answer.retrieval).toBeNull()
  })
})
