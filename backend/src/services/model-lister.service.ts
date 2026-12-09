import { Injectable } from '@nestjs/common'
import { z } from 'zod'

import { LlmProviderId } from '../constants/api.enums'
import type { ModelListRequest } from '../api/requests/model-list.request'
import { LlmFailedException, ValidationFailedException } from '../exceptions'
import { guardedFetch } from '../utils/guarded-fetch'
import { isChatModelId } from '../utils/model-filter'

const OPENAI_MODELS_URL = 'https://api.openai.com/v1/models'
const ANTHROPIC_MODELS_URL = 'https://api.anthropic.com/v1/models?limit=1000'
const ANTHROPIC_VERSION = '2023-06-01'
const LIST_TIMEOUT_MS = 10000
const REJECTED_STATUSES = new Set([401, 403])
const MODELS_PATH = 'models'

const ModelsBodySchema = z.object({ data: z.array(z.object({ id: z.string() })) })

interface ListTarget {
  url: string
  headers: Record<string, string>
  fetcher: typeof fetch
}

const endsWithSlash = (value: string): string => (value.endsWith('/') ? value : `${value}/`)

@Injectable()
export class ModelListerService {
  async list(request: ModelListRequest, apiKey: string | undefined): Promise<string[]> {
    if (!apiKey)
      throw new ValidationFailedException([
        { path: 'apiKey', message: 'validation.apiKeyRequired' },
      ])
    const target = this.targetOf(request, apiKey)
    const response = await this.request(target)
    if (REJECTED_STATUSES.has(response.status))
      throw new ValidationFailedException([
        { path: 'apiKey', message: 'validation.apiKeyRejected' },
      ])
    if (!response.ok) throw new LlmFailedException('The provider could not list its models')
    const parsed = ModelsBodySchema.safeParse(await response.json().catch(() => null))
    if (!parsed.success)
      throw new LlmFailedException('The provider returned an unexpected model list')
    return this.visible(
      request.provider,
      parsed.data.data.map((model) => model.id),
    )
  }

  private targetOf(request: ModelListRequest, apiKey: string): ListTarget {
    switch (request.provider) {
      case LlmProviderId.OpenAi:
        return {
          url: OPENAI_MODELS_URL,
          headers: { Authorization: `Bearer ${apiKey}` },
          fetcher: fetch,
        }
      case LlmProviderId.Anthropic:
        return {
          url: ANTHROPIC_MODELS_URL,
          headers: { 'x-api-key': apiKey, 'anthropic-version': ANTHROPIC_VERSION },
          fetcher: fetch,
        }
      case LlmProviderId.Custom:
        return this.customTarget(request.baseUrl, apiKey)
      default:
        throw new ValidationFailedException([{ path: 'provider', message: 'validation.required' }])
    }
  }

  private customTarget(baseUrl: string | undefined, apiKey: string): ListTarget {
    if (!baseUrl)
      throw new ValidationFailedException([{ path: 'baseUrl', message: 'validation.required' }])
    return {
      url: new URL(MODELS_PATH, endsWithSlash(baseUrl)).toString(),
      headers: { Authorization: `Bearer ${apiKey}` },
      fetcher: guardedFetch,
    }
  }

  private async request({ url, headers, fetcher }: ListTarget): Promise<Response> {
    try {
      return await fetcher(url, { headers, signal: AbortSignal.timeout(LIST_TIMEOUT_MS) })
    } catch (error) {
      if (error instanceof ValidationFailedException) throw error
      throw new LlmFailedException('The provider did not answer')
    }
  }

  private visible(provider: LlmProviderId, ids: string[]): string[] {
    const shown = provider === LlmProviderId.OpenAi ? ids.filter(isChatModelId) : ids
    return [...new Set(shown)].sort((first, second) => first.localeCompare(second))
  }
}
