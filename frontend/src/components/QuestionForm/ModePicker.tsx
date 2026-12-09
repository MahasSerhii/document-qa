'use client'

import type { UseFormRegisterReturn } from 'react-hook-form'

import { RetrievalMode } from '@generated/constants/api.enums'
import { InfoPopover, PopoverPlacement, Select } from '@design-system'

import { MODE_LABELS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { COMPOSER_SELECT_MODE, COMPOSER_TOOL } from '@design-system/styles/chat.styles'

import { ModeHelp } from './ModeHelp'

const MODES = Object.values(RetrievalMode)

export type ModePickerProps = { registration: UseFormRegisterReturn }

export const ModePicker = ({ registration }: ModePickerProps) => {
  const { t } = useI18n()
  return (
    <div className={COMPOSER_TOOL}>
      <Select aria-label={t('chat.mode.label')} className={COMPOSER_SELECT_MODE} {...registration}>
        {MODES.map((mode) => (
          <option key={mode} value={mode}>
            {t(MODE_LABELS[mode])}
          </option>
        ))}
      </Select>
      <InfoPopover label={t('info.label')} placement={PopoverPlacement.Above}>
        <ModeHelp />
      </InfoPopover>
    </div>
  )
}
