'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'

import { DOCUMENT_DESCRIPTION_MAX_LENGTH } from '@generated/constants/api.constants'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  ROW,
  STACK_TIGHT,
  TEXT_MUTED,
  Textarea,
} from '@design-system'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useAsyncAction } from '@hooks/useAsyncAction'

const ENTER_KEY = 'Enter'
const ESCAPE_KEY = 'Escape'

export type DescriptionEditorProps = {
  initial: string
  onSave: (description: string) => Promise<void>
  onCancel: () => void
}

export const DescriptionEditor = ({ initial, onSave, onCancel }: DescriptionEditorProps) => {
  const { t } = useI18n()
  const [text, setText] = useState(initial)
  const fieldRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const field = fieldRef.current
    if (!field) return
    field.focus()
    field.setSelectionRange(field.value.length, field.value.length)
  }, [])

  const submit = useCallback(() => onSave(text), [onSave, text])
  const { run: save, isPending, error } = useAsyncAction(submit)

  const change = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value)
  }, [])

  const handleKey = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === ESCAPE_KEY) onCancel()
      else if (event.key === ENTER_KEY && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault()
        void save()
      }
    },
    [onCancel, save],
  )

  return (
    <div className={STACK_TIGHT}>
      <Textarea
        ref={fieldRef}
        value={text}
        rows={2}
        maxLength={DOCUMENT_DESCRIPTION_MAX_LENGTH}
        aria-label={t('documents.description.label')}
        placeholder={t('documents.description.placeholder')}
        onChange={change}
        onKeyDown={handleKey}
        className="min-h-16 max-h-32 resize-none"
      />
      <ErrorNotice error={error} />
      <div className={`${ROW} justify-between`}>
        <span className={TEXT_MUTED} aria-live="polite">
          {text.length}/{DOCUMENT_DESCRIPTION_MAX_LENGTH}
        </span>
        <div className={ROW}>
          <Button variant={ButtonVariant.Ghost} size={ButtonSize.Sm} onClick={onCancel}>
            {t('chat.edit.cancel')}
          </Button>
          <Button size={ButtonSize.Sm} loading={isPending} onClick={() => save()}>
            {t('documents.description.save')}
          </Button>
        </div>
      </div>
    </div>
  )
}
