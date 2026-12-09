import { API_ROUTES, LLM_API_KEY_HEADER } from '@generated/constants/api.constants'
import type { LlmProviderId } from '@generated/constants/api.enums'
import type { ModelOptions } from '@generated/openapi'
import { zModelList, zModelOptions } from '@generated/openapi/zod.gen'

import { get, post } from './http'

export interface ProviderModelsQuery {
  provider: LlmProviderId
  baseUrl: string
  apiKey: string
  signal: AbortSignal
}

export const fetchModelOptions = (): Promise<ModelOptions> => get(API_ROUTES.models, zModelOptions)

export const fetchProviderModels = async ({
  provider,
  baseUrl,
  apiKey,
  signal,
}: ProviderModelsQuery): Promise<string[]> => {
  const body = { provider, baseUrl: baseUrl.trim() || undefined }
  const result = await post(API_ROUTES.modelsList, zModelList, body, {
    headers: { [LLM_API_KEY_HEADER]: apiKey },
    signal,
  })
  return result.models
}
