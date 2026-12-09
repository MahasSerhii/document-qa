'use client'

import { useMemo } from 'react'

import { DocumentSourceType } from '@generated/constants/api.enums'
import {
  ButtonLink,
  ButtonSize,
  ButtonVariant,
  ExternalLinkIcon,
  Modal,
  ModalSize,
  ROW,
  Show,
  Spinner,
  STACK_TIGHT,
  TEXT_MUTED,
} from '@design-system'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { TRUNCATE } from '@design-system/styles/app.styles'
import { useDocumentPreviewData } from '@hooks/useDocumentPreviewData'
import { locateQuote } from '@utils/locate-quote'

import { SourceText } from './SourceText'

export type PreviewTarget = {
  documentId: string
  quote: string | null
}

export type DocumentPreviewModalProps = {
  target: PreviewTarget | null
  onClose: () => void
}

export const DocumentPreviewModal = ({ target, onClose }: DocumentPreviewModalProps) => {
  const { t } = useI18n()
  const { preview, error, isLoading } = useDocumentPreviewData(target?.documentId ?? null)
  const highlight = useMemo(
    () => (preview && target?.quote ? locateQuote(preview.content, target.quote) : null),
    [preview, target?.quote],
  )
  const isWebPage = preview?.sourceType === DocumentSourceType.Url

  return (
    <Modal
      open={target !== null}
      title={preview?.title ?? t('preview.title')}
      closeLabel={t('preview.close')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <ErrorNotice error={error} />
      <Show when={isLoading}>
        <p className={`${ROW} ${TEXT_MUTED}`} role="status">
          <Spinner />
          {t('preview.loading')}
        </p>
      </Show>
      <Show when={preview}>
        {(document) => (
          <div className={STACK_TIGHT}>
            <div className={ROW}>
              <p className={`${TEXT_MUTED} ${TRUNCATE} font-normal`} title={document.sourceRef}>
                {document.sourceRef}
              </p>
              <Show when={isWebPage}>
                <ButtonLink
                  href={document.sourceRef}
                  external
                  variant={ButtonVariant.Outline}
                  size={ButtonSize.Sm}
                >
                  <ExternalLinkIcon className="size-4" />
                  {t('preview.openPage')}
                </ButtonLink>
              </Show>
            </div>
            <Show
              when={document.content.trim()}
              fallback={<p className={TEXT_MUTED}>{t('preview.empty')}</p>}
            >
              <SourceText content={document.content} highlight={highlight} />
            </Show>
            <Show when={target?.quote && !highlight}>
              <p className={TEXT_MUTED}>{t('preview.quoteNotFound')}</p>
            </Show>
          </div>
        )}
      </Show>
    </Modal>
  )
}
