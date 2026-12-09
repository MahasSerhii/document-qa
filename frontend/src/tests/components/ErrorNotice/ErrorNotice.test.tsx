import { render, screen } from '@testing-library/react'

import { ErrorCode } from '@generated/constants/api.enums'
import { I18nProvider } from '@contexts/I18nContext'
import { ToastProvider } from '@contexts/ToastContext'
import { ApiError } from '@requests/api-error'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'

const show = (error: ApiError) =>
  render(
    <I18nProvider>
      <ToastProvider>
        <ErrorNotice error={error} />
      </ToastProvider>
    </I18nProvider>,
  )

const LIMIT_ERRORS: Array<{ code: ErrorCode; status: number; text: string }> = [
  {
    code: ErrorCode.TooManyDocuments,
    status: 409,
    text: 'Document limit reached. Delete one first.',
  },
  {
    code: ErrorCode.CapacityReached,
    status: 503,
    text: 'The demo storage is full right now. Try again later.',
  },
  {
    code: ErrorCode.BudgetExceeded,
    status: 503,
    text: 'The demo budget for this month is used up.',
  },
]

describe('ErrorNotice toast for limit errors', () => {
  it.each(LIMIT_ERRORS)(
    'shows the readable text and the error number for $code',
    ({ code, status, text }) => {
      show(new ApiError({ code, message: 'server text', status, requestId: 'abcdef12-0000' }))
      expect(screen.getByText(text)).toBeInTheDocument()
      expect(screen.getByText(new RegExp(`${status} · ${code}`))).toBeInTheDocument()
      expect(screen.queryByText('server text')).not.toBeInTheDocument()
    },
  )

  it('keeps the personal limit and the full server apart', () => {
    show(new ApiError({ code: ErrorCode.CapacityReached, message: 'x', status: 503 }))
    expect(screen.queryByText(/Delete one first/)).not.toBeInTheDocument()
  })
})
