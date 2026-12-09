import { LEGACY_WELCOME_KEY, WELCOME_SEEN_KEY } from '@constants/app.constants'
import { orElse } from '@utils/safe-storage'

export const clearWelcomeFlags = (): void =>
  orElse(undefined, () => {
    window.localStorage.removeItem(LEGACY_WELCOME_KEY)
    window.sessionStorage.removeItem(WELCOME_SEEN_KEY)
  })
