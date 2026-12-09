import { WELCOME_STORAGE_KEY } from '@constants/app.constants'

import { readWelcomeDismissed, writeWelcomeDismissed } from '@utils/welcome-storage'

describe('welcome storage', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('is not dismissed on a first visit', () => {
    expect(readWelcomeDismissed()).toBe(false)
  })

  it('remembers the dismissal', () => {
    writeWelcomeDismissed()
    expect(window.localStorage.getItem(WELCOME_STORAGE_KEY)).toBe('true')
    expect(readWelcomeDismissed()).toBe(true)
  })

  it('ignores any other stored value', () => {
    window.localStorage.setItem(WELCOME_STORAGE_KEY, 'yes')
    expect(readWelcomeDismissed()).toBe(false)
  })

  it('works when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readWelcomeDismissed()).toBe(false)
    expect(() => writeWelcomeDismissed()).not.toThrow()
  })
})
