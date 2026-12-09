'use client'

import { DocumentSourceType } from '@generated/constants/api.enums'
import type { Citation } from '@generated/openapi'
import {
  Badge,
  BadgeVariant,
  Button,
  ButtonLink,
  ButtonSize,
  ButtonVariant,
  ExternalLinkIcon,
  ROW,
  Show,
  STACK,
  STACK_TIGHT,
  TEXT_HEADING,
  TEXT_MUTED,
} from '@design-system'

import { useDocumentPreview } from '@contexts/DocumentPreviewContext'
import { useI18n } from '@contexts/I18nContext'
import { SOURCE_QUOTE } from '@design-system/styles/app.styles'

import { sourceAnchorId } from './CitationChip'

export type CitationListProps = { citations: Citation[] }

export const CitationList = ({ citations }: CitationListProps) => {
  const { t } = useI18n()
  const preview = useDocumentPreview()
  return (
    <Show when={citations.length > 0}>
      <section className={STACK}>
        <h3 className={TEXT_HEADING}>{t('chat.citations.title')}</h3>
        <ol className={STACK}>
          {citations.map((citation) => {
            const source = preview.find(citation.documentId)
            return (
              <li
                key={citation.chunkId}
                id={sourceAnchorId(citation.index)}
                className={STACK_TIGHT}
              >
                <div className={`${ROW} flex-wrap`}>
                  <Badge variant={BadgeVariant.Info}>{citation.index}</Badge>
                  <Button
                    variant={ButtonVariant.Link}
                    size={ButtonSize.Inline}
                    title={t('preview.viewInDocument')}
                    onClick={() => preview.open(citation.documentId, citation.quote)}
                  >
                    {citation.documentTitle}
                  </Button>
                  <Show when={citation.page}>
                    {(page) => (
                      <span className={TEXT_MUTED}>{t('chat.citation.page', { page })}</span>
                    )}
                  </Show>
                  <Show when={source?.sourceType === DocumentSourceType.Url ? source : null}>
                    {(page) => (
                      <ButtonLink
                        href={page.sourceRef}
                        external
                        variant={ButtonVariant.Link}
                        size={ButtonSize.Inline}
                        title={page.sourceRef}
                      >
                        <ExternalLinkIcon className="size-3.5" />
                        {t('preview.openPage')}
                      </ButtonLink>
                    )}
                  </Show>
                </div>
                <blockquote className={SOURCE_QUOTE}>{citation.quote}</blockquote>
              </li>
            )
          })}
        </ol>
      </section>
    </Show>
  )
}
