import { WELCOME_STORAGE_KEY } from '@constants/app.constants'
import { orElse } from '@utils/safe-storage'

const DISMISSED = 'true'

export const readWelcomeDismissed = (): boolean =>
  orElse(false, () => window.localStorage.getItem(WELCOME_STORAGE_KEY) === DISMISSED)

export const writeWelcomeDismissed = (): void =>
  orElse(undefined, () => window.localStorage.setItem(WELCOME_STORAGE_KEY, DISMISSED))
