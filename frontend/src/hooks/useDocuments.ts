import { useCallback, useEffect, useMemo, useState } from 'react'

import { DOCUMENT_POLL_INTERVAL_MS, IN_PROGRESS_STATUSES } from '@constants/app.constants'
import type { DocumentDto } from '@generated/openapi'

import { AlertVariant, useToast } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import {
  deleteDocument,
  ingestUrl,
  listDocuments,
  updateDocumentActive,
  updateDocumentDescription,
  uploadDocument,
} from '@requests/documents.requests'

import { useAsyncAction } from './useAsyncAction'

const hasDocumentsInProgress = (documents: DocumentDto[]): boolean =>
  documents.some((document) => IN_PROGRESS_STATUSES.includes(document.status))

export const useDocuments = () => {
  const { t } = useI18n()
  const toast = useToast()
  const [documents, setDocuments] = useState<DocumentDto[]>([])

  const loadAction = useCallback(async () => setDocuments(await listDocuments()), [])
  const uploadAction = useCallback(async (file: File) => {
    await uploadDocument(file)
    setDocuments(await listDocuments())
  }, [])
  const urlAction = useCallback(async (url: string) => {
    await ingestUrl({ url })
    setDocuments(await listDocuments())
  }, [])
  const removeAction = useCallback(async (id: string) => {
    await deleteDocument(id)
    setDocuments((current) => current.filter((document) => document.id !== id))
  }, [])

  const describe = useCallback(async (id: string, description: string) => {
    const updated = await updateDocumentDescription(id, description)
    setDocuments((current) => current.map((document) => (document.id === id ? updated : document)))
  }, [])

  const toggleAction = useCallback(
    async (id: string, active: boolean) => {
      const updated = await updateDocumentActive(id, active)
      setDocuments((current) =>
        current.map((document) => (document.id === id ? updated : document)),
      )
      toast.show(
        t(active ? 'documents.activated' : 'documents.deactivated', { title: updated.title }),
        { variant: active ? AlertVariant.Success : AlertVariant.Info },
      )
    },
    [t, toast],
  )

  const load = useAsyncAction(loadAction)
  const upload = useAsyncAction(uploadAction)
  const addUrl = useAsyncAction(urlAction)
  const remove = useAsyncAction(removeAction)
  const toggle = useAsyncAction(toggleAction)
  const { run: reload } = load

  useEffect(() => {
    void reload()
  }, [reload])

  const polling = hasDocumentsInProgress(documents)
  useEffect(() => {
    if (!polling) return undefined
    const timer = setInterval(() => void reload(), DOCUMENT_POLL_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [polling, reload])

  const error = upload.error ?? addUrl.error ?? remove.error ?? toggle.error ?? load.error
  return useMemo(
    () => ({ documents, upload, addUrl, remove, toggle, describe, error }),
    [documents, upload, addUrl, remove, toggle, describe, error],
  )
}
