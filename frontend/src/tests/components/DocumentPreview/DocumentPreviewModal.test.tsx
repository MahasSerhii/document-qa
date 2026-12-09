import { render, screen } from '@testing-library/react'
import { DocumentSourceType } from '@generated/constants/api.enums'
import type { DocumentPreview } from '@generated/openapi'

import { I18nProvider } from '@contexts/I18nContext'
import { ToastProvider } from '@contexts/ToastContext'

import { DocumentPreviewModal } from '@components/DocumentPreview/DocumentPreviewModal'

const getDocumentPreview = vi.hoisted(() => vi.fn())
vi.mock('@requests/documents.requests', () => ({ getDocumentPreview }))

const page: DocumentPreview = {
  id: 'd1',
  title: 'Pricing page',
  sourceType: DocumentSourceType.Url,
  sourceRef: 'https://example.com/pricing',
  content: '# Pricing\n\nStarter costs 4 euros per month.\n\nPro costs 9 euros.',
}

const renderModal = (target: { documentId: string; quote: string | null } | null) =>
  render(
    <I18nProvider>
      <ToastProvider>
        <DocumentPreviewModal target={target} onClose={vi.fn()} />
      </ToastProvider>
    </I18nProvider>,
  )

describe('DocumentPreviewModal', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    getDocumentPreview.mockReset()
  })

  it('renders nothing while closed and does not load anything', () => {
    renderModal(null)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(getDocumentPreview).not.toHaveBeenCalled()
  })

  it('shows the whole text with numbered lines, marks the cited passage and links web pages out', async () => {
    getDocumentPreview.mockResolvedValue(page)
    const { container } = renderModal({
      documentId: 'd1',
      quote: 'Starter costs 4 euros per month.',
    })
    expect(await screen.findByText('Pricing page')).toBeInTheDocument()
    expect(container.ownerDocument.querySelectorAll('li[data-marked]')).toHaveLength(1)
    const link = screen.getByRole('link', { name: 'Open the page' })
    expect(link).toHaveAttribute('href', 'https://example.com/pricing')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('says so when the cited passage cannot be located, and has no page link for files', async () => {
    getDocumentPreview.mockResolvedValue({
      ...page,
      sourceType: DocumentSourceType.File,
      sourceRef: 'pricing.md',
    })
    renderModal({ documentId: 'd1', quote: 'Enterprise plan' })
    expect(await screen.findByText(/could not be located/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Open the page' })).not.toBeInTheDocument()
  })
})
