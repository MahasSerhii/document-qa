'use client'

import { Button, ButtonSize, ButtonVariant } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { useAsyncAction } from '@hooks/useAsyncAction'

export type NewChatButtonProps = {
  onNewChat: () => Promise<void>
}

export const NewChatButton = ({ onNewChat }: NewChatButtonProps) => {
  const { t } = useI18n()
  const { run, isPending } = useAsyncAction(onNewChat)
  return (
    <Button
      variant={ButtonVariant.Ghost}
      size={ButtonSize.Sm}
      className="self-end"
      disabled={isPending}
      onClick={() => void run()}
    >
      {t('chat.new')}
    </Button>
  )
}
