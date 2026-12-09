'use client'

import type { ChatRequest } from '@generated/api/requests/chat.request'
import type { ModelOptions } from '@generated/openapi'
import { Show, STACK_TIGHT, TEXT_ERROR, Textarea } from '@design-system'

import { ModelSwitcher } from '@components/ModelSwitcher/ModelSwitcher'
import { useI18n } from '@contexts/I18nContext'
import { COMPOSER_BOX, COMPOSER_FIELD, COMPOSER_TOOLS } from '@design-system/styles/chat.styles'
import type { LlmSettings } from '@app-types/settings.types'
import { useQuestionForm } from '@hooks/useQuestionForm'

import { ComposerActions } from './ComposerActions'
import { ModePicker } from './ModePicker'

export type QuestionFormProps = {
  onAsk: (request: ChatRequest) => Promise<void>
  onStop: () => void
  options: ModelOptions | null
  onConfigure: (preset?: Partial<LlmSettings>) => void
}

const QUESTION_ID = 'question'

export const QuestionForm = ({ onAsk, onStop, options, onConfigure }: QuestionFormProps) => {
  const { t } = useI18n()
  const form = useQuestionForm(onAsk)

  return (
    <form onSubmit={form.send} className={STACK_TIGHT} noValidate>
      <div className={COMPOSER_BOX}>
        <Textarea
          id={QUESTION_ID}
          rows={1}
          bare
          aria-label={t('chat.question.label')}
          placeholder={form.progress?.text ?? t('chat.question.placeholder')}
          className={COMPOSER_FIELD}
          {...form.register('question')}
          onKeyDown={form.handleKey}
        />
        <ComposerActions
          hasText={form.hasText}
          isSubmitting={form.isSubmitting}
          onStop={onStop}
          onTranscript={form.handleTranscript}
          onStatus={form.setDictation}
        />
      </div>
      <Show when={form.problem}>
        {(status) => (
          <p role="status" className={TEXT_ERROR}>
            {status.text}
          </p>
        )}
      </Show>
      <div className={COMPOSER_TOOLS}>
        <ModelSwitcher options={options} onConfigure={onConfigure} />
        <ModePicker registration={form.register('mode')} />
      </div>
    </form>
  )
}
