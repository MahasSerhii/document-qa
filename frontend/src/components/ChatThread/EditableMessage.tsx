'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'

import { ChatRequestSchema, type ChatRequest } from '@generated/api/requests/chat.request'
import type { MessageKey } from '@locales'
import type { RetrievalMode } from '@generated/constants/api.enums'
import { Button, ButtonVariant, ROW, Show, STACK_TIGHT, Textarea } from '@design-system'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useAsyncAction } from '@hooks/useAsyncAction'
import { EDITABLE_MESSAGE } from '@design-system/styles/chat.styles'

const ENTER_KEY = 'Enter'
const ESCAPE_KEY = 'Escape'

export type EditableMessageProps = {
  question: string
  mode: RetrievalMode
  onSend: (request: ChatRequest) => Promise<void>
  onCancel: () => void
}

export const EditableMessage = ({ question, mode, onSend, onCancel }: EditableMessageProps) => {
  const { t } = useI18n()
  const [text, setText] = useState(question)
  const [errorKey, setErrorKey] = useState<MessageKey | null>(null)
  const fieldRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const field = fieldRef.current
    if (!field) return
    field.focus()
    field.setSelectionRange(field.value.length, field.value.length)
  }, [])

  const request = useMemo(() => ChatRequestSchema.safeParse({ question: text, mode }), [text, mode])

  const submit = useCallback(async () => {
    if (!request.success) {
      setErrorKey(
        (request.error.issues[0]?.message as MessageKey | undefined) ?? 'validation.required',
      )
      return
    }
    await onSend(request.data)
  }, [request, onSend])
  const { run: send, isPending, error } = useAsyncAction(submit)

  const change = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value)
    setErrorKey(null)
  }, [])

  const handleKey = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === ESCAPE_KEY) onCancel()
      else if (event.key === ENTER_KEY && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault()
        void send()
      }
    },
    [onCancel, send],
  )

  return (
    <div className={`${STACK_TIGHT} ${EDITABLE_MESSAGE}`}>
      <Textarea
        ref={fieldRef}
        value={text}
        rows={3}
        invalid={Boolean(errorKey)}
        aria-label={t('chat.question.label')}
        onChange={change}
        onKeyDown={handleKey}
      />
      <Show when={errorKey}>{(key) => <p className="text-sm text-danger">{t(key)}</p>}</Show>
      <ErrorNotice error={error} />
      <div className={`${ROW} justify-end`}>
        <Button variant={ButtonVariant.Ghost} onClick={onCancel}>
          {t('chat.edit.cancel')}
        </Button>
        <Button loading={isPending} onClick={() => send()}>
          {t('chat.edit.send')}
        </Button>
      </div>
    </div>
  )
}
