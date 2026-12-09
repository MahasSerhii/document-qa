'use client'

import { useCallback, useMemo, type ChangeEvent } from 'react'

import type { ModelOptions } from '@generated/openapi'
import { InfoPopover, PopoverPlacement, Select } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { useSettings } from '@contexts/SettingsContext'
import { COMPOSER_SELECT_MODEL, COMPOSER_TOOL } from '@design-system/styles/chat.styles'
import type { LlmSettings } from '@app-types/settings.types'
import {
  buildChoiceGroups,
  currentChoiceValue,
  findChoice,
  isServerChoice,
  needsSetup,
} from '@utils/model-choices'

const CONFIGURE_CHOICE = '__configure__'

export type ModelSwitcherProps = {
  options: ModelOptions | null
  onConfigure: (preset?: Partial<LlmSettings>) => void
}

export const ModelSwitcher = ({ options, onConfigure }: ModelSwitcherProps) => {
  const { t } = useI18n()
  const { settings, save } = useSettings()
  const groups = useMemo(() => buildChoiceGroups(options, settings), [options, settings])
  const current = currentChoiceValue(settings, options)

  const change = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const value = event.target.value
      if (value === CONFIGURE_CHOICE) return onConfigure()
      const choice = findChoice(groups, value)
      const group = groups.find((item) => item.provider.id === choice?.provider)
      if (!choice || !group) return undefined
      const next = { provider: choice.provider, model: isServerChoice(choice) ? '' : choice.model }
      if (needsSetup(group.provider, settings) || (!choice.model && !isServerChoice(choice)))
        return onConfigure(next)
      save({ ...settings, ...next })
      return undefined
    },
    [groups, onConfigure, save, settings],
  )

  return (
    <div className={COMPOSER_TOOL}>
      <Select
        value={current}
        aria-label={t('settings.model.label')}
        className={COMPOSER_SELECT_MODEL}
        onChange={change}
      >
        {groups.map(({ provider, choices }) => (
          <optgroup key={provider.id} label={provider.label}>
            {choices.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </optgroup>
        ))}
        <option value={CONFIGURE_CHOICE}>{t('settings.configure')}</option>
      </Select>
      <InfoPopover label={t('info.label')} placement={PopoverPlacement.Above}>
        {t('info.provider')}
      </InfoPopover>
    </div>
  )
}
