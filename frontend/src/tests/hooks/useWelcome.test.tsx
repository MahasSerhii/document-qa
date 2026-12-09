import { act, renderHook } from '@testing-library/react'

import { LEGACY_WELCOME_KEY } from '@constants/app.constants'

import { useWelcome } from '@hooks/useWelcome'

describe('useWelcome', () => {
  beforeEach(() => window.localStorage.clear())

  it('stays closed until the header button asks for it', () => {
    const { result } = renderHook(() => useWelcome())
    expect(result.current.isOpen).toBe(false)
  })

  it('opens and closes on request', () => {
    const { result } = renderHook(() => useWelcome())
    act(() => result.current.open())
    expect(result.current.isOpen).toBe(true)
    act(() => result.current.close())
    expect(result.current.isOpen).toBe(false)
  })

  it('deletes the old stored choice', () => {
    window.localStorage.setItem(LEGACY_WELCOME_KEY, 'true')
    renderHook(() => useWelcome())
    expect(window.localStorage.getItem(LEGACY_WELCOME_KEY)).toBeNull()
  })
})
