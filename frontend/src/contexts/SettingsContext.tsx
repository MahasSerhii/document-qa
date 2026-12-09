'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { DEFAULT_SETTINGS } from '@constants/settings.constants'
import type { LlmSettings } from '@app-types/settings.types'
import { readSettings, writeSettings } from '@utils/settings'

interface SettingsValue {
  settings: LlmSettings
  save: (next: LlmSettings) => void
}

const SettingsContext = createContext<SettingsValue | null>(null)

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<LlmSettings>(DEFAULT_SETTINGS)

  useEffect(() => setSettings(readSettings()), [])

  const save = useCallback((next: LlmSettings) => {
    setSettings(next)
    writeSettings(next)
  }, [])

  const value = useMemo(() => ({ settings, save }), [settings, save])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export const useSettings = (): SettingsValue => {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('useSettings must be used inside SettingsProvider')
  return value
}
