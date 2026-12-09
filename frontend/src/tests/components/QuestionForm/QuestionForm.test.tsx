import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'
import { SettingsProvider } from '@contexts/SettingsContext'
import { ToastProvider } from '@contexts/ToastContext'

import { QuestionForm } from '@components/QuestionForm/QuestionForm'

const setup = (onAsk = vi.fn(async () => undefined)) => {
  render(
    <I18nProvider>
      <SettingsProvider>
        <ToastProvider>
          <QuestionForm onAsk={onAsk} onStop={vi.fn()} options={null} onConfigure={vi.fn()} />
        </ToastProvider>
      </SettingsProvider>
    </I18nProvider>,
  )
  return { onAsk, box: screen.getByRole('textbox', { name: 'Your question' }) }
}

describe('QuestionForm', () => {
  it('keeps the send button unavailable, without any error, until there is text', () => {
    const { onAsk, box } = setup()
    const send = screen.getByRole('button', { name: 'Ask' })
    expect(send).toBeDisabled()

    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onAsk).not.toHaveBeenCalled()
    expect(screen.queryByText(/required/i)).not.toBeInTheDocument()

    fireEvent.change(box, { target: { value: '   ' } })
    expect(send).toBeDisabled()

    fireEvent.change(box, { target: { value: 'Hi' } })
    expect(send).toBeEnabled()
  })

  it('sends on Enter and shows the stop button while the answer is written', async () => {
    let finish: () => void = () => undefined
    const onAsk = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    const { box } = setup(onAsk)
    fireEvent.change(box, { target: { value: 'Hello' } })
    fireEvent.keyDown(box, { key: 'Enter' })
    await waitFor(() => expect(onAsk).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('button', { name: 'Stop' })).toBeEnabled()
    finish()
    expect(await screen.findByRole('button', { name: 'Ask' })).toBeDisabled()
  })
})
