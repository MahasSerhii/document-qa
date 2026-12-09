import { useEffect, useState } from 'react'

import type { ModelOptions } from '@generated/openapi'

import { fetchModelOptions } from '@requests/models.requests'

export const useModelOptions = () => {
  const [options, setOptions] = useState<ModelOptions | null>(null)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    let active = true
    fetchModelOptions()
      .then((loaded) => active && setOptions(loaded))
      .catch((caught) => active && setError(caught instanceof Error ? caught : new Error('Failed')))
    return () => {
      active = false
    }
  }, [])

  return { options, error }
}
