import { act, renderHook, waitFor } from '@testing-library/react'
import { AnswerOutcome, Locale, RetrievalMode } from '@generated/constants/api.enums'
import type { ReactNode } from 'react'

import { LOCALE_STORAGE_KEY } from '@constants/app.constants'
import { I18nProvider, useI18n } from '@contexts/I18nContext'
import { SettingsProvider } from '@contexts/SettingsContext'

import { useChat } from '@hooks/useChat'

const streamChat = vi.hoisted(() => vi.fn())
const getChatHistory = vi.hoisted(() => vi.fn())
const clearChatHistory = vi.hoisted(() => vi.fn())
vi.mock('@requests/chat.requests', () => ({ streamChat, getChatHistory, clearChatHistory }))

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider>
    <SettingsProvider>{children}</SettingsProvider>
  </I18nProvider>
)

describe('useChat', () => {
  beforeEach(() => {
    streamChat.mockReset()
    getChatHistory.mockReset().mockResolvedValue({ turns: [] })
    clearChatHistory.mockReset().mockResolvedValue(undefined)
  })

  it('asks the server to answer in the language picked in the language selector', async () => {
    streamChat.mockResolvedValue(undefined)
    window.localStorage.setItem(LOCALE_STORAGE_KEY, Locale.Cs)
    const { result } = renderHook(() => ({ chat: useChat(), i18n: useI18n() }), { wrapper })
    await waitFor(() => expect(result.current.i18n.locale).toBe(Locale.Cs))

    await act(() =>
      result.current.chat.ask({
        question: 'Hi',
        mode: RetrievalMode.Hybrid,
        language: Locale.En,
        replaceLast: false,
      }),
    )
    const sent = streamChat.mock.calls[0]?.[0] as { language: Locale }
    expect(sent.language).toBe(Locale.Cs)
    window.localStorage.removeItem(LOCALE_STORAGE_KEY)
  })

  it('tells the server when the latest question is being replaced', async () => {
    streamChat.mockResolvedValue(undefined)
    const { result } = renderHook(() => useChat(), { wrapper })
    const request = {
      question: 'First?',
      mode: RetrievalMode.Hybrid,
      language: Locale.En,
      replaceLast: false,
    }
    await act(() => result.current.ask(request))
    await act(() => result.current.editLast({ ...request, question: 'First, edited?' }))
    const [asked, edited] = streamChat.mock.calls.map((call) => call[0] as { replaceLast: boolean })
    expect(asked?.replaceLast).toBe(false)
    expect(edited?.replaceLast).toBe(true)
  })

  it('restores the conversation the server remembers and clears it for a new chat', async () => {
    getChatHistory.mockResolvedValue({
      turns: [
        {
          question: 'What is it?',
          answer: 'A demo [1].',
          outcome: AnswerOutcome.Answered,
          citations: [],
        },
      ],
    })
    const { result } = renderHook(() => useChat(), { wrapper })
    await waitFor(() => expect(result.current.turns).toHaveLength(1))
    expect(result.current.turns[0]?.question).toBe('What is it?')
    expect(result.current.turns[0]?.answer.answer).toBe('A demo [1].')

    await act(() => result.current.newChat())
    expect(clearChatHistory).toHaveBeenCalledTimes(1)
    expect(result.current.turns).toHaveLength(0)
  })
})
