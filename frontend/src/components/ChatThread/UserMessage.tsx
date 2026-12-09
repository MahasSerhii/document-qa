'use client'

import { Button, ButtonSize, ButtonVariant, PencilIcon, Show } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { BUBBLE_USER, MESSAGE_USER } from '@design-system/styles/chat.styles'

export type UserMessageProps = {
  question: string
  onEdit?: () => void
}

export const UserMessage = ({ question, onEdit }: UserMessageProps) => {
  const { t } = useI18n()
  return (
    <div className={MESSAGE_USER}>
      <Show when={onEdit}>
        {(edit) => (
          <Button
            variant={ButtonVariant.Ghost}
            size={ButtonSize.IconSm}
            aria-label={t('chat.edit')}
            title={t('chat.edit')}
            onClick={edit}
          >
            <PencilIcon />
          </Button>
        )}
      </Show>
      <p className={BUBBLE_USER}>{question}</p>
    </div>
  )
}
