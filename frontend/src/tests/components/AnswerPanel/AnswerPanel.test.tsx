import { AnswerOutcome, RetrievalMode } from '@generated/constants/api.enums'
import { render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'
import { ToastProvider } from '@contexts/ToastContext'
import { ChatStatus, type ChatState } from '@app-types/chat.types'
import { INITIAL_ANSWER } from '@hooks/chatReducer'

import { AnswerPanel } from '@components/AnswerPanel/AnswerPanel'

const done: ChatState = {
  ...INITIAL_ANSWER,
  status: ChatStatus.Done,
  answer: 'Backups run nightly.',
  outcome: AnswerOutcome.Answered,
}

const renderPanel = (state: ChatState) =>
  render(
    <I18nProvider>
      <ToastProvider>
        <AnswerPanel state={state} />
      </ToastProvider>
    </I18nProvider>,
  )

describe('AnswerPanel search line', () => {
  it('shows the retrieval mode and the number of passages that were checked', () => {
    renderPanel({ ...done, retrieval: { mode: RetrievalMode.Keyword, passages: 4 } })
    expect(screen.getByText('Search: Keyword, 4 passages checked')).toBeInTheDocument()
  })

  it('shows nothing about the search for a reply that did not search', () => {
    renderPanel(done)
    expect(screen.queryByText(/Search:/)).not.toBeInTheDocument()
  })
})
