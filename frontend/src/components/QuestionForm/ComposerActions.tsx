'use client'

import { useCallback, useMemo } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  DictationButton,
  SendIcon,
  Show,
  StopIcon,
  type DictationLabels,
  type DictationStatusText,
} from '@design-system'

import { SPEECH_LANGUAGES } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { COMPOSER_ACTIONS } from '@design-system/styles/chat.styles'
import { transcribeAudio } from '@requests/voice.requests'

export type ComposerActionsProps = {
  hasText: boolean
  isSubmitting: boolean
  onStop: () => void
  onTranscript: (text: string) => void
  onStatus: (status: DictationStatusText | null) => void
}

export const ComposerActions = ({
  hasText,
  isSubmitting,
  onStop,
  onTranscript,
  onStatus,
}: ComposerActionsProps) => {
  const { t, locale } = useI18n()
  const labels = useMemo<DictationLabels>(
    () => ({
      start: t('dictation.start'),
      stop: t('dictation.stop'),
      listening: t('dictation.listening'),
      unsupported: t('dictation.unsupported'),
      denied: t('dictation.denied'),
      failed: t('dictation.failed'),
      privacy: t('dictation.privacy'),
    }),
    [t],
  )
  const transcribe = useCallback((audio: Blob) => transcribeAudio(audio, locale), [locale])

  return (
    <div className={COMPOSER_ACTIONS}>
      <DictationButton
        language={SPEECH_LANGUAGES[locale]}
        labels={labels}
        onTranscript={onTranscript}
        transcribe={transcribe}
        size={ButtonSize.IconRound}
        idleVariant={ButtonVariant.Ghost}
        onStatus={onStatus}
      />
      <Show
        when={isSubmitting}
        fallback={
          <Button
            type="submit"
            size={ButtonSize.IconRound}
            disabled={!hasText}
            aria-label={t('chat.ask')}
            title={t('chat.ask')}
          >
            <SendIcon className="size-4" />
          </Button>
        }
      >
        <Button
          size={ButtonSize.IconRound}
          onClick={onStop}
          aria-label={t('chat.stop')}
          title={t('chat.stop')}
        >
          <StopIcon className="size-4 fill-current" />
        </Button>
      </Show>
    </div>
  )
}
