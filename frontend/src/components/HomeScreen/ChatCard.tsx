'use client'

import { useCallback, useState } from 'react'

import type { ChatRequest } from '@generated/api/requests/chat.request'
import type { ModelOptions } from '@generated/openapi'
import { CARD_FIT, Card, Show } from '@design-system'

import { ChatThread } from '@components/ChatThread/ChatThread'
import { NewChatButton } from '@components/NewChatButton/NewChatButton'
import { QuestionForm } from '@components/QuestionForm/QuestionForm'
import { useI18n } from '@contexts/I18nContext'
import { CHAT_COLUMN } from '@design-system/styles/chat.styles'
import type { LlmSettings } from '@app-types/settings.types'
import type { useChat } from '@hooks/useChat'

export type ChatCardProps = {
  chat: ReturnType<typeof useChat>
  options: ModelOptions | null
  onConfigure: (preset?: Partial<LlmSettings>) => void
}

export const ChatCard = ({ chat, options, onConfigure }: ChatCardProps) => {
  const { t } = useI18n()
  const { turns, ask, editLast, stop, newChat, isStreaming } = chat
  const [isEditing, setIsEditing] = useState(false)
  const startEdit = useCallback(() => setIsEditing(true), [])
  const stopEdit = useCallback(() => setIsEditing(false), [])
  const handleEdit = useCallback(
    (request: ChatRequest) => {
      setIsEditing(false)
      return editLast(request)
    },
    [editLast],
  )

  return (
    <Card title={t('chat.title')} className={CARD_FIT}>
      <div className={CHAT_COLUMN}>
        <Show when={turns.length > 0 && !isStreaming}>
          <NewChatButton onNewChat={newChat} />
        </Show>
        <ChatThread
          turns={turns}
          isStreaming={isStreaming}
          isEditing={isEditing}
          onEditLast={startEdit}
          onCancelEdit={stopEdit}
          onSubmitEdit={handleEdit}
        />
        <QuestionForm onAsk={ask} onStop={stop} options={options} onConfigure={onConfigure} />
      </div>
    </Card>
  )
}
