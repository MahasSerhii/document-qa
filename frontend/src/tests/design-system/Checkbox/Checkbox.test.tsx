import { fireEvent, render, screen } from '@testing-library/react'

import { Checkbox } from '@design-system/Checkbox/Checkbox'

describe('Checkbox', () => {
  it('is labelled by its text and reports the new state', () => {
    const onCheckedChange = vi.fn()
    render(
      <Checkbox checked={false} onCheckedChange={onCheckedChange}>
        Never show me again
      </Checkbox>,
    )
    fireEvent.click(screen.getByLabelText('Never show me again'))
    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })
})
