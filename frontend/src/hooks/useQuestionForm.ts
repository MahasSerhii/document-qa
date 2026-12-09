import { useCallback, useState, type KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'
import {
  ChatRequestSchema,
  type ChatRequest,
  type ChatRequestInput,
} from '@generated/api/requests/chat.request'
import { RetrievalMode } from '@generated/constants/api.enums'
import type { DictationStatusText } from '@design-system'

const ENTER_KEY = 'Enter'

export const useQuestionForm = (onAsk: (request: ChatRequest) => Promise<void>) => {
  const [dictation, setDictation] = useState<DictationStatusText | null>(null)
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<ChatRequestInput, undefined, ChatRequest>({
    resolver: zodResolver(ChatRequestSchema),
    defaultValues: { question: '', mode: RetrievalMode.Hybrid },
  })
  const hasText = Boolean(watch('question')?.trim())

  const submit = useCallback(
    (request: ChatRequest) => {
      setValue('question', '')
      return onAsk(request)
    },
    [onAsk, setValue],
  )
  const send = handleSubmit(submit)

  const handleKey = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key !== ENTER_KEY || event.shiftKey || event.nativeEvent.isComposing) return
      event.preventDefault()
      if (!isSubmitting && hasText) void send()
    },
    [isSubmitting, hasText, send],
  )

  const handleTranscript = useCallback(
    (text: string) => {
      const current = getValues('question').trim()
      setValue('question', current ? `${current} ${text}` : text, { shouldValidate: true })
    },
    [getValues, setValue],
  )

  return {
    register,
    send,
    handleKey,
    handleTranscript,
    hasText,
    isSubmitting,
    setDictation,
    progress: dictation && !dictation.isError ? dictation : null,
    problem: dictation?.isError ? dictation : null,
  }
}
