import { API_ROUTES, LLM_API_KEY_HEADER, SESSION_HEADER } from '@generated/constants/api.constants'
import type { ChatRequest } from '@generated/api/requests/chat.request'
import type { ChatHistory, StreamEvent } from '@generated/openapi'
import { zChatHistory } from '@generated/openapi/zod.gen'

import { getSessionId } from '@utils/session'
import { parseSseBuffer } from '@utils/sse-parser'

import { ApiError } from './api-error'
import { HttpMethod, get, remove, send } from './http'

const EMPTY_BODY_MESSAGE = 'The server sent no stream'

const sessionHeaders = (): Record<string, string> => ({ [SESSION_HEADER]: getSessionId() })

export const getChatHistory = (): Promise<ChatHistory> =>
  get(API_ROUTES.chatHistory, zChatHistory, { headers: sessionHeaders() })

export const clearChatHistory = (): Promise<void> =>
  remove(API_ROUTES.chatHistory, { headers: sessionHeaders() })

export const streamChat = async (
  request: ChatRequest,
  signal: AbortSignal,
  onEvent: (event: StreamEvent) => void,
  apiKey?: string,
): Promise<void> => {
  const response = await send(API_ROUTES.chat, {
    method: HttpMethod.Post,
    headers: {
      'Content-Type': 'application/json',
      ...sessionHeaders(),
      ...(apiKey ? { [LLM_API_KEY_HEADER]: apiKey } : {}),
    },
    body: JSON.stringify(request),
    signal,
  })
  if (!response.body) throw new ApiError({ code: null, message: EMPTY_BODY_MESSAGE })

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parsed = parseSseBuffer(buffer)
    buffer = parsed.rest
    parsed.events.forEach(onEvent)
  }
}
