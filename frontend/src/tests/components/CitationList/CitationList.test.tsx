import { fireEvent, render, screen } from '@testing-library/react'
import { DocumentSourceType, DocumentStatus } from '@generated/constants/api.enums'
import type { Citation, DocumentDto } from '@generated/openapi'

import { DocumentPreviewContext } from '@contexts/DocumentPreviewContext'
import { I18nProvider } from '@contexts/I18nContext'

import { CitationList } from '@components/CitationList/CitationList'

const citation: Citation = {
  index: 1,
  chunkId: 'c1',
  documentId: 'd1',
  documentTitle: 'Pricing page',
  page: null,
  quote: 'Starter costs 4 euros per month.',
}

const webPage: DocumentDto = {
  id: 'd1',
  title: 'Pricing page',
  sourceType: DocumentSourceType.Url,
  sourceRef: 'https://example.com/pricing',
  status: DocumentStatus.Ready,
  errorMessage: null,
  description: null,
  isDefault: false,
  isActive: true,
  chunkCount: 2,
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('CitationList', () => {
  it('opens the document at the cited passage and links web pages out', () => {
    const open = vi.fn()
    render(
      <I18nProvider>
        <DocumentPreviewContext.Provider value={{ open, find: () => webPage }}>
          <CitationList citations={[citation]} />
        </DocumentPreviewContext.Provider>
      </I18nProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pricing page' }))
    expect(open).toHaveBeenCalledWith('d1', 'Starter costs 4 euros per month.')
    expect(screen.getByRole('link', { name: 'Open the page' })).toHaveAttribute(
      'href',
      'https://example.com/pricing',
    )
  })

  it('has no page link for an uploaded file', () => {
    render(
      <I18nProvider>
        <DocumentPreviewContext.Provider
          value={{
            open: vi.fn(),
            find: () => ({ ...webPage, sourceType: DocumentSourceType.File }),
          }}
        >
          <CitationList citations={[citation]} />
        </DocumentPreviewContext.Provider>
      </I18nProvider>,
    )
    expect(screen.queryByRole('link', { name: 'Open the page' })).not.toBeInTheDocument()
  })
})
