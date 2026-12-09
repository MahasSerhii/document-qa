import { fireEvent, render, screen } from '@testing-library/react'
import { DocumentSourceType, DocumentStatus } from '@generated/constants/api.enums'
import type { DocumentDto } from '@generated/openapi'

import { I18nProvider } from '@contexts/I18nContext'
import { DocumentPreviewContext } from '@contexts/DocumentPreviewContext'
import { ToastProvider } from '@contexts/ToastContext'

import { DocumentListItem } from '@components/DocumentList/DocumentListItem'

const document: DocumentDto = {
  id: 'doc-1',
  title: 'Handbook',
  sourceType: DocumentSourceType.File,
  sourceRef: 'handbook.md',
  status: DocumentStatus.Ready,
  errorMessage: null,
  description: null,
  isDefault: false,
  isActive: true,
  chunkCount: 7,
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('DocumentListItem', () => {
  it('shows title, status and chunk count, and removes through the callback', async () => {
    const onRemove = vi.fn(async () => undefined)
    const onDescribe = vi.fn(async () => undefined)
    render(
      <I18nProvider>
        <ToastProvider>
          <ul>
            <DocumentListItem
              document={document}
              onRemove={onRemove}
              onDescribe={onDescribe}
              onToggle={vi.fn(async () => undefined)}
            />
          </ul>
        </ToastProvider>
      </I18nProvider>,
    )
    expect(screen.getByText('Handbook')).toBeInTheDocument()
    expect(screen.getByText('Ready')).toBeInTheDocument()
    expect(screen.getByText('7 chunks')).toBeInTheDocument()
    expect(screen.getByText('MD')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onRemove).toHaveBeenCalledWith('doc-1')
  })

  it('edits the description in place with the cursor at the end and saves on Enter', async () => {
    const onDescribe = vi.fn(async () => undefined)
    render(
      <I18nProvider>
        <ToastProvider>
          <ul>
            <DocumentListItem
              document={{ ...document, description: 'Old text' }}
              onRemove={vi.fn(async () => undefined)}
              onDescribe={onDescribe}
              onToggle={vi.fn(async () => undefined)}
            />
          </ul>
        </ToastProvider>
      </I18nProvider>,
    )
    expect(screen.getByText('Old text')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit description' }))
    const field = screen.getByRole('textbox') as HTMLTextAreaElement
    expect(globalThis.document.activeElement).toBe(field)
    expect(field.selectionStart).toBe('Old text'.length)
    fireEvent.change(field, { target: { value: 'New text' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(onDescribe).toHaveBeenCalledWith('doc-1', 'New text')
  })

  it('keeps the built-in document read-only', () => {
    render(
      <I18nProvider>
        <ToastProvider>
          <ul>
            <DocumentListItem
              document={{ ...document, isDefault: true }}
              onRemove={vi.fn(async () => undefined)}
              onDescribe={vi.fn(async () => undefined)}
              onToggle={vi.fn(async () => undefined)}
            />
          </ul>
        </ToastProvider>
      </I18nProvider>,
    )
    expect(screen.getByText('Built-in')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Edit description' })).toBeNull()
  })

  it('switches the document on or off through the callback', () => {
    const onToggle = vi.fn(async () => undefined)
    render(
      <I18nProvider>
        <ToastProvider>
          <ul>
            <DocumentListItem
              document={document}
              onRemove={vi.fn(async () => undefined)}
              onDescribe={vi.fn(async () => undefined)}
              onToggle={onToggle}
            />
          </ul>
        </ToastProvider>
      </I18nProvider>,
    )
    fireEvent.click(screen.getByRole('switch', { name: 'Use as a source' }))
    expect(onToggle).toHaveBeenCalledWith('doc-1', false)
  })

  it('shows the full title as a tooltip when it is cut with an ellipsis', () => {
    render(
      <I18nProvider>
        <ToastProvider>
          <ul>
            <DocumentListItem
              document={{ ...document, title: 'A very long handbook title' }}
              onRemove={vi.fn(async () => undefined)}
              onDescribe={vi.fn(async () => undefined)}
              onToggle={vi.fn(async () => undefined)}
            />
          </ul>
        </ToastProvider>
      </I18nProvider>,
    )
    expect(screen.getByText('A very long handbook title')).toHaveAttribute(
      'title',
      'A very long handbook title',
    )
  })

  it('opens the preview from the eye button, only for documents that are ready', () => {
    const open = vi.fn()
    const wrap = (doc: DocumentDto) => (
      <I18nProvider>
        <ToastProvider>
          <DocumentPreviewContext.Provider value={{ open, find: () => null }}>
            <ul>
              <DocumentListItem
                document={doc}
                onRemove={vi.fn(async () => undefined)}
                onDescribe={vi.fn(async () => undefined)}
                onToggle={vi.fn(async () => undefined)}
              />
            </ul>
          </DocumentPreviewContext.Provider>
        </ToastProvider>
      </I18nProvider>
    )
    const { rerender } = render(wrap(document))
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    expect(open).toHaveBeenCalledWith('doc-1')

    rerender(wrap({ ...document, status: DocumentStatus.Processing }))
    expect(screen.getByRole('button', { name: 'Preview' })).toBeDisabled()
  })
})
