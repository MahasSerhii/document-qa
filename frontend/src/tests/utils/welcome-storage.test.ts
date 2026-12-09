import { LEGACY_WELCOME_KEY, WELCOME_SEEN_KEY } from '@constants/app.constants'

import { clearWelcomeFlags } from '@utils/welcome-storage'

describe('welcome storage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('removes the old "don\'t show again" and "seen" flags', () => {
    window.localStorage.setItem(LEGACY_WELCOME_KEY, 'true')
    window.sessionStorage.setItem(WELCOME_SEEN_KEY, 'true')
    clearWelcomeFlags()
    expect(window.localStorage.getItem(LEGACY_WELCOME_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(WELCOME_SEEN_KEY)).toBeNull()
  })

  it('works when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => clearWelcomeFlags()).not.toThrow()
  })
})
