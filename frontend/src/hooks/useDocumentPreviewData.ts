import { useEffect, useState } from 'react'

import type { DocumentPreview } from '@generated/openapi'

import { getDocumentPreview } from '@requests/documents.requests'

interface PreviewData {
  preview: DocumentPreview | null
  error: Error | null
  isLoading: boolean
}

const IDLE: PreviewData = { preview: null, error: null, isLoading: false }

export const useDocumentPreviewData = (documentId: string | null): PreviewData => {
  const [data, setData] = useState<PreviewData>(IDLE)

  useEffect(() => {
    if (!documentId) {
      setData(IDLE)
      return undefined
    }
    const abort = new AbortController()
    setData({ preview: null, error: null, isLoading: true })
    getDocumentPreview(documentId, abort.signal)
      .then((preview) => setData({ preview, error: null, isLoading: false }))
      .catch((caught) => {
        if (abort.signal.aborted) return
        const error = caught instanceof Error ? caught : new Error('Request failed')
        setData({ preview: null, error, isLoading: false })
      })
    return () => abort.abort()
  }, [documentId])

  return data
}
