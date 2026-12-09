import { useCallback, useMemo, useState } from 'react'

import type { DocumentDto } from '@generated/openapi'

import { filterDocuments } from '@utils/document-search'

export const useDocumentSearch = (documents: DocumentDto[]) => {
  const [query, setQuery] = useState('')
  const visible = useMemo(() => filterDocuments(documents, query), [documents, query])
  const clear = useCallback(() => setQuery(''), [])
  return useMemo(
    () => ({ query, setQuery, clear, visible, isFiltered: query.trim().length > 0 }),
    [query, clear, visible],
  )
}
