import { useCallback, useEffect, useState } from 'react'

import { readWelcomeDismissed, writeWelcomeDismissed } from '@utils/welcome-storage'

export const useWelcome = () => {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!readWelcomeDismissed()) setIsOpen(true)
  }, [])

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback((dontShowAgain: boolean) => {
    if (dontShowAgain) writeWelcomeDismissed()
    setIsOpen(false)
  }, [])

  return { isOpen, open, close }
}
