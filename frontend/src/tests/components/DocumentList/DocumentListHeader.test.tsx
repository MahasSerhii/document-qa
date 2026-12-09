import { render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'

import { DocumentListHeader } from '@components/DocumentList/DocumentListHeader'

describe('DocumentListHeader', () => {
  it('shows the label and the number of items', () => {
    render(
      <I18nProvider>
        <DocumentListHeader count={4} />
      </I18nProvider>,
    )
    expect(screen.getByText('Your sources')).toBeInTheDocument()
    expect(screen.getByLabelText('4 items')).toHaveTextContent('4')
  })

  it('shows shown/total while a search hides items', () => {
    render(
      <I18nProvider>
        <DocumentListHeader count={1} total={4} />
      </I18nProvider>,
    )
    expect(screen.getByLabelText('4 items')).toHaveTextContent('1/4')
  })
})
