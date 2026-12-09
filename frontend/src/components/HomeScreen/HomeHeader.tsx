'use client'

import { useCallback, useState } from 'react'

import {
  Button,
  ButtonLink,
  ButtonSize,
  ButtonVariant,
  CalendarIcon,
  ChartIcon,
  InfoIcon,
  ROW,
  ROW_BETWEEN_WRAP,
  TEXT_MUTED,
  TEXT_PAGE_TITLE,
} from '@design-system'

import { UsageDialog } from '@components/UsageDialog/UsageDialog'
import { LanguageSwitch } from '@components/LanguageSwitch/LanguageSwitch'
import { BOOK_MEETING_URL } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'

export type HomeHeaderProps = {
  onOpenGuide: () => void
}

export const HomeHeader = ({ onOpenGuide }: HomeHeaderProps) => {
  const { t } = useI18n()
  const [isUsageOpen, setIsUsageOpen] = useState(false)
  const openUsage = useCallback(() => setIsUsageOpen(true), [])
  const closeUsage = useCallback(() => setIsUsageOpen(false), [])
  return (
    <header className={ROW_BETWEEN_WRAP}>
      <div>
        <h1 className={TEXT_PAGE_TITLE}>{t('app.title')}</h1>
        <p className={`${TEXT_MUTED} hidden sm:block`}>{t('app.subtitle')}</p>
      </div>
      <div className={`${ROW} flex-wrap`}>
        <ButtonLink
          href={BOOK_MEETING_URL}
          external
          variant={ButtonVariant.Primary}
          size={ButtonSize.Sm}
        >
          <CalendarIcon className="size-4" />
          {t('header.bookMeeting')}
        </ButtonLink>
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={onOpenGuide}>
          <InfoIcon className="size-4" />
          {t('header.guide')}
        </Button>
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={openUsage}>
          <ChartIcon className="size-4" />
          {t('usage.link')}
        </Button>
        <LanguageSwitch />
        <UsageDialog open={isUsageOpen} onClose={closeUsage} />
      </div>
    </header>
  )
}
