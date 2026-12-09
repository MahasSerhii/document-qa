'use client'

import { useCallback } from 'react'

import { CARD_FIT, Card, SCROLL_LIST, Show } from '@design-system'

import { DocumentList } from '@components/DocumentList/DocumentList'
import { DocumentListHeader } from '@components/DocumentList/DocumentListHeader'
import { DocumentSearch } from '@components/DocumentList/DocumentSearch'
import { DocumentUploader } from '@components/DocumentUploader/DocumentUploader'
import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { UrlIngestForm } from '@components/UrlIngestForm/UrlIngestForm'
import { useI18n } from '@contexts/I18nContext'
import { useDocumentSearch } from '@hooks/useDocumentSearch'
import type { useDocuments } from '@hooks/useDocuments'

export type DocumentsCardProps = { docs: ReturnType<typeof useDocuments> }

export const DocumentsCard = ({ docs }: DocumentsCardProps) => {
  const { t } = useI18n()
  const { documents, upload, addUrl, remove, toggle, describe, error } = docs
  const search = useDocumentSearch(documents)
  const { run: uploadFile } = upload
  const { run: addDocumentUrl } = addUrl
  const { run: removeDocument } = remove
  const { run: toggleDocument } = toggle

  const handleUpload = useCallback((file: File) => uploadFile(file), [uploadFile])
  const handleUrl = useCallback((url: string) => addDocumentUrl(url), [addDocumentUrl])
  const handleToggle = useCallback(
    (id: string, active: boolean) => toggleDocument(id, active),
    [toggleDocument],
  )
  const handleRemove = useCallback((id: string) => removeDocument(id), [removeDocument])

  return (
    <Card title={t('documents.title')} className={CARD_FIT}>
      <DocumentUploader onUpload={handleUpload} isUploading={upload.isPending} />
      <UrlIngestForm onSubmit={handleUrl} />
      <ErrorNotice error={error} />
      <DocumentListHeader count={search.visible.length} total={documents.length} />
      <Show when={documents.length > 0}>
        <DocumentSearch value={search.query} onChange={search.setQuery} />
      </Show>
      <div className={SCROLL_LIST}>
        <DocumentList
          documents={search.visible}
          isFiltered={search.isFiltered && documents.length > 0}
          onRemove={handleRemove}
          onDescribe={describe}
          onToggle={handleToggle}
        />
      </div>
    </Card>
  )
}
