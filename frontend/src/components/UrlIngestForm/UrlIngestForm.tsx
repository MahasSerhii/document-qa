'use client'

import { useCallback } from 'react'
import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { UrlIngestSchema, type UrlIngestInput } from '@generated/api/requests/document.request'
import type { MessageKey } from '@locales'
import { Button, ButtonVariant, FormField, Input, ROW } from '@design-system'

import { useI18n } from '@contexts/I18nContext'

export type UrlIngestFormProps = { onSubmit: (url: string) => Promise<void> }

const FIELD_ID = 'document-url'

const OptionalUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .pipe(z.union([z.literal(''), UrlIngestSchema.shape.url])),
})

export const UrlIngestForm = ({ onSubmit }: UrlIngestFormProps) => {
  const { t } = useI18n()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UrlIngestInput>({ resolver: zodResolver(OptionalUrlSchema) })

  const submit = useCallback(
    async ({ url }: UrlIngestInput) => {
      if (!url) return
      await onSubmit(url)
      reset()
    },
    [onSubmit, reset],
  )
  const errorKey = errors.url?.message
  const error = errorKey ? t(errorKey as MessageKey) : undefined

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <FormField
        id={FIELD_ID}
        label={t('documents.url.label')}
        info={t('info.documentsUrl')}
        infoLabel={t('info.label')}
        error={error}
      >
        <div className={ROW}>
          <Input
            id={FIELD_ID}
            type="url"
            invalid={Boolean(error)}
            placeholder={t('documents.url.placeholder')}
            {...register('url')}
          />
          <Button type="submit" variant={ButtonVariant.Secondary} loading={isSubmitting}>
            {t('documents.url.submit')}
          </Button>
        </div>
      </FormField>
    </form>
  )
}
