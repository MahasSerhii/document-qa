'use client'

import { RetrievalMode } from '@generated/constants/api.enums'
import type { MessageKey } from '@locales'

import { MODE_LABELS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'

const MODE_DESCRIPTIONS: Record<RetrievalMode, MessageKey> = {
  [RetrievalMode.Keyword]: 'info.mode.keyword',
  [RetrievalMode.Vector]: 'info.mode.vector',
  [RetrievalMode.Hybrid]: 'info.mode.hybrid',
}

export const ModeHelp = () => {
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-2">
      <p>{t('info.mode')}</p>
      <ul className="flex flex-col gap-1.5">
        {Object.values(RetrievalMode).map((mode) => (
          <li key={mode}>
            <strong>{t(MODE_LABELS[mode])}</strong> {t(MODE_DESCRIPTIONS[mode])}
          </li>
        ))}
      </ul>
    </div>
  )
}
