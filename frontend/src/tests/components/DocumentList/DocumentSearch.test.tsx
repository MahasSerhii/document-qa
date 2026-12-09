import { fireEvent, render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'

import { DocumentSearch } from '@components/DocumentList/DocumentSearch'

describe('DocumentSearch', () => {
  it('reports what is typed', () => {
    const onChange = vi.fn()
    render(
      <I18nProvider>
        <DocumentSearch value="" onChange={onChange} />
      </I18nProvider>,
    )
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search sources' }), {
      target: { value: 'refund' },
    })
    expect(onChange).toHaveBeenCalledWith('refund')
  })
})
