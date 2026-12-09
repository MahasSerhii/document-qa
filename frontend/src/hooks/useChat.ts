import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'

import type { ChatRequest } from '@generated/api/requests/chat.request'

import { useI18n } from '@contexts/I18nContext'
import { useSettings } from '@contexts/SettingsContext'
import { ChatActionType, ChatStatus } from '@app-types/chat.types'
import { clearChatHistory, getChatHistory, streamChat } from '@requests/chat.requests'
import { apiKeyOf, toModelSelection } from '@utils/settings'

import { chatReducer, INITIAL_CHAT_STATE } from './chatReducer'

export const useChat = () => {
  const [state, dispatch] = useReducer(chatReducer, INITIAL_CHAT_STATE)
  const { settings } = useSettings()
  const { locale } = useI18n()
  const controller = useRef<AbortController | null>(null)
  const isStreaming = state.turns.at(-1)?.answer.status === ChatStatus.Streaming

  const run = useCallback(
    async (request: ChatRequest, replaceLast: boolean) => {
      if (controller.current) return
      const abort = new AbortController()
      controller.current = abort
      dispatch({ type: ChatActionType.Start, request, replaceLast })
      try {
        await streamChat(
          { ...request, replaceLast, language: locale, model: toModelSelection(settings) },
          abort.signal,
          (event) => dispatch({ type: ChatActionType.Event, event }),
          apiKeyOf(settings),
        )
        if (!abort.signal.aborted) dispatch({ type: ChatActionType.Ended })
      } catch (caught) {
        if (!abort.signal.aborted) {
          dispatch({
            type: ChatActionType.Fail,
            error: caught instanceof Error ? caught : new Error('Request failed'),
          })
        }
      } finally {
        controller.current = null
      }
    },
    [settings, locale],
  )

  const ask = useCallback((request: ChatRequest) => run(request, false), [run])
  const editLast = useCallback((request: ChatRequest) => run(request, true), [run])

  const stop = useCallback(() => {
    controller.current?.abort()
    dispatch({ type: ChatActionType.Stop })
  }, [])

  useEffect(() => {
    let isCurrent = true
    getChatHistory()
      .then(({ turns }) => {
        if (isCurrent && turns.length > 0) dispatch({ type: ChatActionType.Restore, turns })
      })
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [])

  const newChat = useCallback(async () => {
    controller.current?.abort()
    dispatch({ type: ChatActionType.Reset })
    await clearChatHistory().catch(() => undefined)
  }, [])

  useEffect(() => () => controller.current?.abort(), [])

  return useMemo(
    () => ({ turns: state.turns, ask, editLast, stop, newChat, isStreaming }),
    [state.turns, ask, editLast, stop, newChat, isStreaming],
  )
}
