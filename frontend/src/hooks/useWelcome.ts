import { useCallback, useEffect, useState } from 'react'

import { clearWelcomeFlags } from '@utils/welcome-storage'

export const useWelcome = () => {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    clearWelcomeFlags()
  }, [])

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])

  return { isOpen, open, close }
}
