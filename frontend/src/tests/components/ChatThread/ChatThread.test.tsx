import { RetrievalMode } from '@generated/constants/api.enums'
import { fireEvent, render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'
import { ToastProvider } from '@contexts/ToastContext'
import { ChatStatus, type ChatTurn } from '@app-types/chat.types'
import { INITIAL_ANSWER } from '@hooks/chatReducer'

import { ChatThread } from '@components/ChatThread/ChatThread'

const turn = (id: number, question: string): ChatTurn => ({
  id,
  question,
  mode: RetrievalMode.Hybrid,
  answer: { ...INITIAL_ANSWER, status: ChatStatus.Done, answer: `Answer ${id}` },
})

const renderThread = (
  isStreaming: boolean,
  onEditLast = vi.fn(),
  isEditing = false,
  onSubmitEdit = vi.fn(),
) => {
  render(
    <I18nProvider>
      <ToastProvider>
        <ChatThread
          turns={[turn(1, 'First'), turn(2, 'Second')]}
          isStreaming={isStreaming}
          isEditing={isEditing}
          onEditLast={onEditLast}
          onCancelEdit={vi.fn()}
          onSubmitEdit={onSubmitEdit}
        />
      </ToastProvider>
    </I18nProvider>,
  )
  return onEditLast
}

describe('ChatThread', () => {
  it('lets only the latest question be edited', () => {
    const onEditLast = renderThread(false)
    const buttons = screen.getAllByRole('button', { name: 'Edit' })
    expect(buttons).toHaveLength(1)
    fireEvent.click(buttons[0] as HTMLElement)
    expect(onEditLast).toHaveBeenCalledTimes(1)
  })

  it('hides editing while an answer is streaming', () => {
    renderThread(true)
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
  })

  it('turns the latest question into a text box with the cursor at its end', () => {
    renderThread(false, vi.fn(), true)
    const field = screen.getByRole('textbox') as HTMLTextAreaElement
    expect(field.value).toBe('Second')
    expect(document.activeElement).toBe(field)
    expect(field.selectionStart).toBe('Second'.length)
    expect(screen.queryByText('Answer 2')).toBeNull()
  })

  it('sends the edited text on Enter and cancels on Escape', () => {
    const onSubmitEdit = vi.fn().mockResolvedValue(undefined)
    renderThread(false, vi.fn(), true, onSubmitEdit)
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: 'Second, reworded' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(onSubmitEdit).toHaveBeenCalledWith(
      expect.objectContaining({ question: 'Second, reworded' }),
    )
  })

  it('does not send an empty question', () => {
    const onSubmitEdit = vi.fn()
    renderThread(false, vi.fn(), true, onSubmitEdit)
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: '   ' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(onSubmitEdit).not.toHaveBeenCalled()
    expect(screen.getByText('This field is required.')).toBeTruthy()
  })
})
