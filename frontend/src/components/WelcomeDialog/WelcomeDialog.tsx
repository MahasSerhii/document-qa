'use client'

import { useState } from 'react'

import { Button, ButtonVariant, Checkbox, Modal, ModalSize, STACK, TEXT_BODY } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import {
  WELCOME_FOOTER,
  WELCOME_STEP,
  WELCOME_STEP_BODY,
  WELCOME_STEP_NUMBER,
  WELCOME_STEP_TITLE,
} from '@design-system/styles/welcome.styles'
import { WELCOME_STEPS } from '@app-types/welcome.types'

import { OllamaGuide } from './OllamaGuide'

export type WelcomeDialogProps = {
  open: boolean
  onClose: (dontShowAgain: boolean) => void
  onConfigure: () => void
}

export const WelcomeDialog = ({ open, onClose, onConfigure }: WelcomeDialogProps) => {
  const { t } = useI18n()
  const [dontShowAgain, setDontShowAgain] = useState(false)
  const close = () => onClose(dontShowAgain)
  const configure = () => {
    close()
    onConfigure()
  }
  return (
    <Modal
      open={open}
      title={t('welcome.title')}
      closeLabel={t('welcome.close')}
      size={ModalSize.Lg}
      onClose={close}
    >
      <div className={STACK}>
        <p className={TEXT_BODY}>{t('welcome.intro')}</p>
        <ol className={STACK}>
          {WELCOME_STEPS.map((step, index) => (
            <li key={step.title} className={WELCOME_STEP}>
              <span className={WELCOME_STEP_NUMBER} aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3 className={WELCOME_STEP_TITLE}>{t(step.title)}</h3>
                <p className={WELCOME_STEP_BODY}>{t(step.body)}</p>
              </div>
            </li>
          ))}
        </ol>
        <OllamaGuide />
        <div className={WELCOME_FOOTER}>
          <Checkbox checked={dontShowAgain} onCheckedChange={setDontShowAgain}>
            {t('welcome.skip')}
          </Checkbox>
          <div className="flex gap-2">
            <Button variant={ButtonVariant.Outline} onClick={configure}>
              {t('welcome.models')}
            </Button>
            <Button onClick={close}>{t('welcome.start')}</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
