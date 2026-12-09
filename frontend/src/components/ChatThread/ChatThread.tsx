'use client'

import { useEffect, useRef } from 'react'

import type { ChatRequest } from '@generated/api/requests/chat.request'
import { Hide, Show } from '@design-system'

import { AnswerPanel } from '@components/AnswerPanel/AnswerPanel'
import { useI18n } from '@contexts/I18nContext'
import { EMPTY_THREAD, THREAD } from '@design-system/styles/chat.styles'
import type { ChatTurn } from '@app-types/chat.types'

import { EditableMessage } from './EditableMessage'
import { UserMessage } from './UserMessage'

export type ChatThreadProps = {
  turns: ChatTurn[]
  isStreaming: boolean
  isEditing: boolean
  onEditLast: () => void
  onCancelEdit: () => void
  onSubmitEdit: (request: ChatRequest) => Promise<void>
}

export const ChatThread = ({
  turns,
  isStreaming,
  isEditing,
  onEditLast,
  onCancelEdit,
  onSubmitEdit,
}: ChatThreadProps) => {
  const { t } = useI18n()
  const endRef = useRef<HTMLDivElement>(null)
  const lastAnswer = turns.at(-1)?.answer.answer
  const lastId = turns.at(-1)?.id

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' })
  }, [lastAnswer, lastId])

  return (
    <div className={THREAD} role="log" aria-live="polite">
      <Show when={turns.length > 0} fallback={<p className={EMPTY_THREAD}>{t('chat.empty')}</p>}>
        {turns.map((turn, position) => {
          const isLast = position === turns.length - 1
          return (
            <div key={turn.id} className="flex flex-col gap-3">
              <Show
                when={isLast && isEditing}
                fallback={
                  <UserMessage
                    question={turn.question}
                    onEdit={isLast && !isStreaming ? onEditLast : undefined}
                  />
                }
              >
                <EditableMessage
                  question={turn.question}
                  mode={turn.mode}
                  onSend={onSubmitEdit}
                  onCancel={onCancelEdit}
                />
              </Show>
              <Hide when={isLast && isEditing}>
                <AnswerPanel state={turn.answer} />
              </Hide>
            </div>
          )
        })}
      </Show>
      <div ref={endRef} />
    </div>
  )
}
