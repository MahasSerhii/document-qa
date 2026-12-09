import { DocumentSourceType, DocumentStatus } from '@generated/constants/api.enums'
import type { DocumentDto } from '@generated/openapi'

import { filterDocuments } from '@utils/document-search'

const make = (id: string, title: string, description: string | null): DocumentDto => ({
  id,
  title,
  sourceType: DocumentSourceType.File,
  sourceRef: `${id}.md`,
  status: DocumentStatus.Ready,
  errorMessage: null,
  description,
  isDefault: false,
  isActive: true,
  chunkCount: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
})

const documents = [make('a', 'Refund policy', 'Annual plans'), make('b', 'Handbook', null)]

describe('filterDocuments', () => {
  it('returns everything for an empty query', () => {
    expect(filterDocuments(documents, '   ')).toEqual(documents)
  })

  it('matches title and description, ignoring case, all words required', () => {
    expect(filterDocuments(documents, 'REFUND').map((d) => d.id)).toEqual(['a'])
    expect(filterDocuments(documents, 'annual refund').map((d) => d.id)).toEqual(['a'])
    expect(filterDocuments(documents, 'annual handbook')).toEqual([])
  })
})
