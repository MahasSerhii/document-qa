import { useCallback, useState } from 'react'

import type { LlmSettings } from '@app-types/settings.types'

export const useSettingsPanel = () => {
  const [preset, setPreset] = useState<Partial<LlmSettings> | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const open = useCallback((next?: Partial<LlmSettings>) => {
    setPreset(next ?? null)
    setIsOpen(true)
  }, [])
  const close = useCallback(() => setIsOpen(false), [])
  return { preset: preset ?? undefined, isOpen, open, close }
}
