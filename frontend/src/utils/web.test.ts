import { ErrorCode, Locale, RetrievalMode, StreamEventType } from '@generated/constants/api.enums'

import { ChatActionType, ChatStatus, type ChatThreadState } from '@app-types/chat.types'
import { ApiError, errorMessageKey, errorReference } from '@requests/api-error'
import { segmentAnswer } from '@utils/answer-text'
import { chatReducer, INITIAL_CHAT_STATE } from '@hooks/chatReducer'
import { parseSseBuffer } from '@utils/sse-parser'

const frame = (payload: object): string => `data: ${JSON.stringify(payload)}\n\n`

describe('parseSseBuffer', () => {
  it('parses complete events and keeps the unfinished tail', () => {
    const buffer = frame({ type: StreamEventType.Delta, text: 'Hi' }) + 'data: {"type":"tok'
    const { events, rest } = parseSseBuffer(buffer)
    expect(events).toEqual([{ type: StreamEventType.Delta, text: 'Hi' }])
    expect(rest).toBe('data: {"type":"tok')
  })

  it('skips malformed and unknown events', () => {
    const buffer =
      'data: not json\n\n' +
      frame({ type: 'mystery' }) +
      frame({ type: StreamEventType.Meta, queryId: 'q1' })
    expect(parseSseBuffer(buffer).events).toEqual([{ type: StreamEventType.Meta, queryId: 'q1' }])
  })
})

describe('chatReducer', () => {
  const start = (state: ChatThreadState, question: string, replaceLast = false) =>
    chatReducer(state, {
      type: ChatActionType.Start,
      request: { question, mode: RetrievalMode.Hybrid, language: Locale.En, replaceLast: false },
      replaceLast,
    })
  const token = (text: string) => ({
    type: ChatActionType.Event as const,
    event: { type: StreamEventType.Delta as const, text },
  })

  it('accumulates tokens on the newest turn', () => {
    let state = start(INITIAL_CHAT_STATE, 'Q1')
    expect(state.turns[0]?.answer.status).toBe(ChatStatus.Streaming)
    state = chatReducer(state, token('Hello '))
    state = chatReducer(state, token('world'))
    expect(state.turns[0]?.answer.answer).toBe('Hello world')
  })

  it('keeps the part of the answer that arrived when it is stopped, and ignores a stop when idle', () => {
    let state = start(INITIAL_CHAT_STATE, 'Q1')
    state = chatReducer(state, token('Partial'))
    state = chatReducer(state, { type: ChatActionType.Stop })
    expect(state.turns[0]?.answer.status).toBe(ChatStatus.Stopped)
    expect(state.turns[0]?.answer.answer).toBe('Partial')
    expect(chatReducer(INITIAL_CHAT_STATE, { type: ChatActionType.Stop })).toBe(INITIAL_CHAT_STATE)
  })

  it('keeps earlier turns and only streams into the last one', () => {
    let state = start(INITIAL_CHAT_STATE, 'Q1')
    state = chatReducer(state, token('A1'))
    state = start(state, 'Q2')
    state = chatReducer(state, token('A2'))
    expect(state.turns.map((turn) => turn.answer.answer)).toEqual(['A1', 'A2'])
  })

  it('replaces the last turn when the latest question is edited', () => {
    let state = start(INITIAL_CHAT_STATE, 'Q1')
    state = chatReducer(state, token('A1'))
    state = start(state, 'Q1 edited', true)
    expect(state.turns).toHaveLength(1)
    expect(state.turns[0]?.question).toBe('Q1 edited')
    expect(state.turns[0]?.answer.answer).toBe('')
  })

  it('records stream errors on the turn', () => {
    let state = start(INITIAL_CHAT_STATE, 'Q1')
    state = chatReducer(state, {
      type: ChatActionType.Event,
      event: { type: StreamEventType.Error, message: 'boom' },
    })
    expect(state.turns[0]?.answer.status).toBe(ChatStatus.Failed)
    expect(state.turns[0]?.answer.error?.message).toBe('boom')
  })

  it('keeps the error code of a stream error, so the toast shows a translated text and a number', () => {
    let state = start(INITIAL_CHAT_STATE, 'Q1')
    state = chatReducer(state, {
      type: ChatActionType.Event,
      event: { type: StreamEventType.Error, message: 'down', code: ErrorCode.LlmFailed },
    })
    const error = state.turns[0]?.answer.error as Error
    expect(errorMessageKey(error)).toBe('error.LLM_FAILED')
    expect(errorReference(error)).toBe('LLM_FAILED')
  })

  it('uses a general code when the server sent none', () => {
    let state = start(INITIAL_CHAT_STATE, 'Q1')
    state = chatReducer(state, {
      type: ChatActionType.Event,
      event: { type: StreamEventType.Error, message: 'boom' },
    })
    const error = state.turns[0]?.answer.error as Error
    expect(errorMessageKey(error)).toBe('error.INTERNAL_ERROR')
    expect(errorReference(error)).toBe('INTERNAL_ERROR')
  })
})

describe('segmentAnswer', () => {
  const citation = {
    index: 1,
    chunkId: 'c',
    documentId: 'd',
    documentTitle: 'T',
    page: null,
    quote: 'q',
  }

  it('turns known markers into citation segments only', () => {
    expect(segmentAnswer('Fact [1] and ghost [9].', [citation])).toEqual([
      { kind: 'text', text: 'Fact ' },
      { kind: 'citation', index: 1 },
      { kind: 'text', text: ' and ghost ' },
      { kind: 'text', text: '[9]' },
      { kind: 'text', text: '.' },
    ])
  })
})

describe('errorMessageKey', () => {
  it('maps backend codes to translation keys and everything else to network', () => {
    expect(errorMessageKey(new ApiError({ code: ErrorCode.BudgetExceeded, message: 'x' }))).toBe(
      'error.BUDGET_EXCEEDED',
    )
    expect(errorMessageKey(new Error('offline'))).toBe('error.network')
    expect(errorMessageKey(new ApiError({ code: null, message: 'Not Found', status: 404 }))).toBe(
      'error.unexpectedResponse',
    )
  })
})

describe('errorReference', () => {
  it('shows HTTP status, code and a short request id for backend errors', () => {
    const error = new ApiError({
      code: ErrorCode.BudgetExceeded,
      message: 'x',
      status: 503,
      requestId: '1a2b3c4d-5e6f',
    })
    expect(errorReference(error)).toBe('503 · BUDGET_EXCEEDED · 1a2b3c4d')
  })

  it('includes the URL that answered, so a wrong server is easy to spot', () => {
    const error = new ApiError({
      code: null,
      message: 'Not Found',
      status: 404,
      url: 'http://127.0.0.1:3000/api/documents',
    })
    expect(errorReference(error)).toBe('404 · http://127.0.0.1:3000/api/documents')
  })

  it('shows NETWORK and the browser message for failures without a response', () => {
    expect(errorReference(new TypeError('Failed to fetch'))).toBe('NETWORK · Failed to fetch')
  })

  it('is never empty, even for an ApiError that carries no status, code or URL', () => {
    expect(errorReference(new ApiError({ code: null, message: 'The server sent no stream' }))).toBe(
      'NETWORK · The server sent no stream',
    )
  })
})
