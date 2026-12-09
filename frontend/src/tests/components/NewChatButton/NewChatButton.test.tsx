import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'

import { NewChatButton } from '@components/NewChatButton/NewChatButton'

describe('NewChatButton', () => {
  it('starts a new chat once, even when clicked twice quickly', async () => {
    let finish: () => void = () => undefined
    const onNewChat = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    render(
      <I18nProvider>
        <NewChatButton onNewChat={onNewChat} />
      </I18nProvider>,
    )
    const button = screen.getByRole('button', { name: 'New chat' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(onNewChat).toHaveBeenCalledTimes(1)
    finish()
    await waitFor(() => expect(button).toBeEnabled())
  })
})
