import { LlmProviderId } from '@generated/constants/api.enums'
import { act, renderHook, waitFor } from '@testing-library/react'

import { ApiError } from '@requests/api-error'
import * as requests from '@requests/models.requests'

import { useProviderModels } from '@hooks/useProviderModels'

const INPUT = {
  provider: LlmProviderId.OpenAi,
  enabled: true,
  apiKey: 'sk-1234567890',
  baseUrl: '',
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useProviderModels', () => {
  it('does nothing without a long enough key', () => {
    const spy = vi.spyOn(requests, 'fetchProviderModels')
    const { result } = renderHook(() => useProviderModels({ ...INPUT, apiKey: 'sk' }))
    expect(result.current).toEqual({ models: [], loading: false, error: null })
    expect(spy).not.toHaveBeenCalled()
  })

  it('loads the provider list after a short pause', async () => {
    vi.spyOn(requests, 'fetchProviderModels').mockResolvedValue(['gpt-4o'])
    const { result } = renderHook(() => useProviderModels(INPUT))
    expect(result.current.loading).toBe(true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(700)
    })
    await waitFor(() => expect(result.current.models).toEqual(['gpt-4o']))
    expect(result.current.loading).toBe(false)
  })

  it('keeps the validation message when the key is rejected', async () => {
    vi.spyOn(requests, 'fetchProviderModels').mockRejectedValue(
      new ApiError({
        code: null,
        message: 'x',
        status: 400,
        fields: [{ path: 'apiKey', message: 'validation.apiKeyRejected' }],
      }),
    )
    const { result } = renderHook(() => useProviderModels(INPUT))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(700)
    })
    await waitFor(() => expect(result.current.error).toBe('validation.apiKeyRejected'))
    expect(result.current.models).toEqual([])
  })
})
