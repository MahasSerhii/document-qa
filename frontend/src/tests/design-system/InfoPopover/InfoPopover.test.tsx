import { fireEvent, render, screen } from '@testing-library/react'

import { InfoPopover } from '@design-system/InfoPopover/InfoPopover'

const renderPopover = () =>
  render(<InfoPopover label="More information">Explains the field.</InfoPopover>)

describe('InfoPopover', () => {
  it('opens on click and closes on a second click', () => {
    renderPopover()
    expect(screen.queryByRole('note')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'More information' }))
    expect(screen.getByRole('note').textContent).toBe('Explains the field.')
    fireEvent.click(screen.getByRole('button', { name: 'More information' }))
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('closes on Escape and on an outside click', () => {
    renderPopover()
    const button = screen.getByRole('button', { name: 'More information' })
    fireEvent.click(button)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('note')).toBeNull()
    fireEvent.click(button)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('note')).toBeNull()
  })
})
