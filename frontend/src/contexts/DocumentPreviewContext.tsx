'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

import type { DocumentDto } from '@generated/openapi'

import {
  DocumentPreviewModal,
  type PreviewTarget,
} from '@components/DocumentPreview/DocumentPreviewModal'

export type DocumentPreviewApi = {
  open: (documentId: string, quote?: string) => void
  find: (documentId: string) => DocumentDto | null
}

const NOT_AVAILABLE: DocumentPreviewApi = { open: () => undefined, find: () => null }

export const DocumentPreviewContext = createContext<DocumentPreviewApi>(NOT_AVAILABLE)

export type DocumentPreviewProviderProps = { documents: DocumentDto[]; children: ReactNode }

export const DocumentPreviewProvider = ({ documents, children }: DocumentPreviewProviderProps) => {
  const [target, setTarget] = useState<PreviewTarget | null>(null)
  const open = useCallback(
    (documentId: string, quote?: string) => setTarget({ documentId, quote: quote ?? null }),
    [],
  )
  const close = useCallback(() => setTarget(null), [])
  const find = useCallback(
    (documentId: string) => documents.find((document) => document.id === documentId) ?? null,
    [documents],
  )
  const api = useMemo(() => ({ open, find }), [open, find])

  return (
    <DocumentPreviewContext.Provider value={api}>
      {children}
      <DocumentPreviewModal target={target} onClose={close} />
    </DocumentPreviewContext.Provider>
  )
}

export const useDocumentPreview = (): DocumentPreviewApi => useContext(DocumentPreviewContext)
