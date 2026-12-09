'use client'

import { useCallback, useRef, type ChangeEvent } from 'react'

import { Button, ButtonVariant, STACK_TIGHT, TEXT_MUTED, UploadIcon } from '@design-system'

import { FILE_ACCEPT } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { FILE_INPUT_HIDDEN } from '@design-system/styles/app.styles'

export type DocumentUploaderProps = {
  onUpload: (file: File) => Promise<void>
  isUploading: boolean
}

export const DocumentUploader = ({ onUpload, isUploading }: DocumentUploaderProps) => {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)

  const handleChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (file) await onUpload(file)
    },
    [onUpload],
  )
  const openPicker = useCallback(() => inputRef.current?.click(), [])

  return (
    <div className={STACK_TIGHT}>
      <input
        ref={inputRef}
        type="file"
        accept={FILE_ACCEPT}
        className={FILE_INPUT_HIDDEN}
        onChange={handleChange}
        tabIndex={-1}
        aria-hidden="true"
      />
      <Button variant={ButtonVariant.Secondary} loading={isUploading} onClick={openPicker}>
        <UploadIcon />
        {t('documents.upload')}
      </Button>
      <p className={TEXT_MUTED}>{t('documents.uploadHint')}</p>
    </div>
  )
}
