import { render, screen } from '@testing-library/react'

import { SourceText } from '@components/DocumentPreview/SourceText'

describe('SourceText', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('numbers every source line and marks the highlighted ones', () => {
    const { container } = render(
      <SourceText content={'one\ntwo\nthree'} highlight={{ start: 2, end: 3 }} />,
    )
    expect(screen.getByText('two')).toBeInTheDocument()
    expect(container.querySelectorAll('li')).toHaveLength(3)
    expect(container.querySelectorAll('[data-marked]')).toHaveLength(2)
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })

  it('marks nothing without a highlight', () => {
    const { container } = render(<SourceText content={'a\nb'} highlight={null} />)
    expect(container.querySelectorAll('[data-marked]')).toHaveLength(0)
  })
})
