import { useEffect, useState } from 'react'

import type { UsageSummary } from '@generated/openapi'

import { fetchUsageSummary } from '@requests/usage.requests'

export interface UsageSummaryState {
  summary: UsageSummary | null
  loading: boolean
  error: Error | null
}

const IDLE: UsageSummaryState = { summary: null, loading: false, error: null }

export const useUsageSummary = (enabled: boolean): UsageSummaryState => {
  const [state, setState] = useState<UsageSummaryState>(IDLE)

  useEffect(() => {
    if (!enabled) return undefined
    const controller = new AbortController()
    setState((current) => ({ ...current, loading: true, error: null }))
    fetchUsageSummary(controller.signal)
      .then((summary) => setState({ summary, loading: false, error: null }))
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        const error = caught instanceof Error ? caught : new Error('Failed')
        setState({ summary: null, loading: false, error })
      })
    return () => controller.abort()
  }, [enabled])

  return state
}
