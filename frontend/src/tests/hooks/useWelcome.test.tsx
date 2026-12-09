import { act, renderHook } from '@testing-library/react'

import { WELCOME_STORAGE_KEY } from '@constants/app.constants'

import { useWelcome } from '@hooks/useWelcome'

describe('useWelcome', () => {
  beforeEach(() => window.localStorage.clear())

  it('opens on the first visit', () => {
    const { result } = renderHook(() => useWelcome())
    expect(result.current.isOpen).toBe(true)
  })

  it('stays closed once the visitor chose not to see it again', () => {
    const first = renderHook(() => useWelcome())
    act(() => first.result.current.close(true))
    expect(window.localStorage.getItem(WELCOME_STORAGE_KEY)).toBe('true')
    first.unmount()
    const second = renderHook(() => useWelcome())
    expect(second.result.current.isOpen).toBe(false)
  })

  it('comes back on the next visit when it was only closed', () => {
    const first = renderHook(() => useWelcome())
    act(() => first.result.current.close(false))
    expect(first.result.current.isOpen).toBe(false)
    first.unmount()
    expect(renderHook(() => useWelcome()).result.current.isOpen).toBe(true)
  })

  it('can be reopened from the header after it was dismissed for good', () => {
    const { result } = renderHook(() => useWelcome())
    act(() => result.current.close(true))
    act(() => result.current.open())
    expect(result.current.isOpen).toBe(true)
  })
})
