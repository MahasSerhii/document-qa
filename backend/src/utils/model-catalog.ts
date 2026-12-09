import { LlmProviderId } from '../constants/api.enums'

export interface ProviderPreset {
  label: string
  requiresKey: boolean
  usesBaseUrl: boolean
  defaultModel: string
  models: string[]
}

const KEYLESS = { requiresKey: false, usesBaseUrl: false } as const
const KEYED = { requiresKey: true, usesBaseUrl: false } as const

const NO_MODELS = { defaultModel: '', models: [] as string[] }

export const PROVIDER_PRESETS: Record<
  Exclude<LlmProviderId, LlmProviderId.Ollama>,
  ProviderPreset
> = {
  [LlmProviderId.Server]: {
    label: 'Server default',
    ...KEYLESS,
    ...NO_MODELS,
  },
  [LlmProviderId.OpenAi]: {
    label: 'OpenAI (ChatGPT)',
    ...KEYED,
    ...NO_MODELS,
  },
  [LlmProviderId.Anthropic]: {
    label: 'Anthropic (Claude)',
    ...KEYED,
    ...NO_MODELS,
  },
  [LlmProviderId.Custom]: {
    label: 'Other (OpenAI-compatible)',
    requiresKey: true,
    usesBaseUrl: true,
    ...NO_MODELS,
  },
}

export const OLLAMA_PRESET: ProviderPreset = {
  label: 'Local (Ollama)',
  requiresKey: false,
  usesBaseUrl: false,
  ...NO_MODELS,
}
