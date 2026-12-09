import { fireEvent, render, screen } from '@testing-library/react'

import { Switch } from '@design-system/Switch/Switch'

describe('Switch', () => {
  it('exposes its state and reports the opposite value on click', () => {
    const onCheckedChange = vi.fn()
    render(<Switch checked label="Use as a source" onCheckedChange={onCheckedChange} />)
    const toggle = screen.getByRole('switch', { name: 'Use as a source' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(toggle)
    expect(onCheckedChange).toHaveBeenCalledWith(false)
  })
})
