import { useEffect, useState } from 'react'

import type { MessageKey } from '@locales'
import type { LlmProviderId } from '@generated/constants/api.enums'

import { ApiError, errorMessageKey } from '@requests/api-error'
import { fetchProviderModels } from '@requests/models.requests'

const DEBOUNCE_MS = 600
const MIN_KEY_LENGTH = 8
const VALIDATION_PREFIX = 'validation.'

export interface ProviderModelsQueryInput {
  provider: LlmProviderId
  enabled: boolean
  apiKey: string
  baseUrl: string
}

export interface ProviderModelsState {
  models: string[]
  loading: boolean
  error: MessageKey | null
}

const IDLE: ProviderModelsState = { models: [], loading: false, error: null }

const errorKeyOf = (error: Error): MessageKey => {
  const fieldMessage = error instanceof ApiError ? error.fields[0]?.message : undefined
  return fieldMessage?.startsWith(VALIDATION_PREFIX)
    ? (fieldMessage as MessageKey)
    : errorMessageKey(error)
}

export const useProviderModels = ({
  provider,
  enabled,
  apiKey,
  baseUrl,
}: ProviderModelsQueryInput): ProviderModelsState => {
  const [state, setState] = useState<ProviderModelsState>(IDLE)
  const key = apiKey.trim()

  useEffect(() => {
    if (!enabled || key.length < MIN_KEY_LENGTH) {
      setState(IDLE)
      return undefined
    }
    const controller = new AbortController()
    setState((current) => ({ ...current, loading: true, error: null }))
    const timer = window.setTimeout(() => {
      fetchProviderModels({ provider, baseUrl, apiKey: key, signal: controller.signal })
        .then((models) => setState({ models, loading: false, error: null }))
        .catch((caught: unknown) => {
          if (controller.signal.aborted) return
          const error = caught instanceof Error ? caught : new Error('Failed')
          setState({ models: [], loading: false, error: errorKeyOf(error) })
        })
    }, DEBOUNCE_MS)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [provider, enabled, key, baseUrl])

  return state
}
