'use client'

import { useCallback, useMemo } from 'react'

import { AnswerOutcome } from '@generated/constants/api.enums'
import { Hide, Show, STACK, TEXT_BODY, TypingDots } from '@design-system'

import { CitationChip } from '@components/CitationList/CitationChip'
import { CitationList } from '@components/CitationList/CitationList'
import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useDocumentPreview } from '@contexts/DocumentPreviewContext'
import { useI18n } from '@contexts/I18nContext'
import { BUBBLE_ASSISTANT } from '@design-system/styles/chat.styles'
import { FOOTER_LINE } from '@design-system/styles/app.styles'
import { ChatStatus, type ChatState } from '@app-types/chat.types'
import { MODE_LABELS } from '@constants/app.constants'
import { segmentAnswer } from '@utils/answer-text'

const USAGE_COST_DECIMALS = 5

export type AnswerPanelProps = { state: ChatState }

export const AnswerPanel = ({ state }: AnswerPanelProps) => {
  const { t } = useI18n()
  const segments = useMemo(
    () => segmentAnswer(state.answer, state.citations),
    [state.answer, state.citations],
  )
  const preview = useDocumentPreview()
  const openCitation = useCallback(
    (index: number) => {
      const citation = state.citations.find((candidate) => candidate.index === index)
      if (citation) preview.open(citation.documentId, citation.quote)
    },
    [preview, state.citations],
  )
  const isRefused = state.outcome === AnswerOutcome.Refused
  const isAnswering = state.status === ChatStatus.Streaming
  const isStopped = state.status === ChatStatus.Stopped

  return (
    <Hide when={state.status === ChatStatus.Idle}>
      <div className={`${STACK} ${BUBBLE_ASSISTANT}`}>
        <Show
          when={isRefused}
          fallback={
            <AnswerText
              segments={segments}
              onOpenCitation={state.citations.length > 0 ? openCitation : undefined}
            />
          }
        >
          <p className={TEXT_BODY}>{t('answer.notFound')}</p>
        </Show>
        <Show when={isStopped}>
          <p className={FOOTER_LINE}>{t('chat.stopped')}</p>
        </Show>
        <Show when={isAnswering}>
          <TypingDots label={t('chat.asking')} />
        </Show>
        <CitationList citations={state.citations} />
        <Show when={state.usage}>
          {(usage) => (
            <p className={FOOTER_LINE}>
              {t('chat.usage', {
                tokensIn: usage.tokensIn,
                tokensOut: usage.tokensOut,
                cost: usage.costUsd.toFixed(USAGE_COST_DECIMALS),
                latency: Math.round(usage.latencyMs),
              })}
            </p>
          )}
        </Show>
        <Show when={state.retrieval}>
          {(retrieval) => (
            <p className={FOOTER_LINE}>
              {t('chat.retrieval', {
                mode: t(MODE_LABELS[retrieval.mode]),
                passages: retrieval.passages,
              })}
            </p>
          )}
        </Show>
        <ErrorNotice error={state.error} />
      </div>
    </Hide>
  )
}

type AnswerTextProps = {
  segments: ReturnType<typeof segmentAnswer>
  onOpenCitation?: (index: number) => void
}

const AnswerText = ({ segments, onOpenCitation }: AnswerTextProps) =>
  segments.length === 0 ? null : (
    <p className={TEXT_BODY}>
      {segments.map((segment, position) =>
        segment.kind === 'citation' ? (
          <CitationChip
            key={`${segment.index}-${position}`}
            index={segment.index}
            onOpen={onOpenCitation}
          />
        ) : (
          <span key={`${position}-${segment.text.length}`}>{segment.text}</span>
        ),
      )}
    </p>
  )
