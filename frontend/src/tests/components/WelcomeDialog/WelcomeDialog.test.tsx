import { fireEvent, render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'

import { WelcomeDialog } from '@components/WelcomeDialog/WelcomeDialog'

const setup = () => {
  const onClose = vi.fn()
  const onConfigure = vi.fn()
  render(
    <I18nProvider>
      <WelcomeDialog open onClose={onClose} onConfigure={onConfigure} />
    </I18nProvider>,
  )
  return { onClose, onConfigure }
}

describe('WelcomeDialog', () => {
  it('explains the three first steps', () => {
    setup()
    expect(screen.getByRole('dialog', { name: 'Welcome to Document Q&A' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map((item) => item.textContent)).toEqual([
      'Add a document',
      'Choose who writes the answers',
      'Ask a question',
    ])
  })

  it('shows the Ollama install commands for Mac and Windows', () => {
    setup()
    expect(screen.getByText('Optional: install free local models (Ollama)')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mac' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Windows' })).toBeInTheDocument()
    expect(screen.getByText(/brew install ollama/)).toBeInTheDocument()
    expect(screen.getByText(/winget install Ollama.Ollama/)).toBeInTheDocument()
    expect(screen.getByText(/ollama pull bge-m3/)).toBeInTheDocument()
  })

  it('closes for this session only when the box is left unchecked', () => {
    const { onClose } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(onClose).toHaveBeenCalledWith(false)
  })

  it('remembers the choice when "Don\'t show this again" is checked', () => {
    const { onClose } = setup()
    fireEvent.click(screen.getByRole('checkbox', { name: "Don't show this again" }))
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(onClose).toHaveBeenCalledWith(true)
  })

  it('closes and opens the model settings from the second step', () => {
    const { onClose, onConfigure } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Set up a model' }))
    expect(onClose).toHaveBeenCalledWith(false)
    expect(onConfigure).toHaveBeenCalledTimes(1)
  })
})
