import { z } from 'zod'
import {
  DEFAULT_CHAT_HISTORY_TTL_HOURS,
  DEFAULT_CONTEXT_MESSAGES,
  DEFAULT_MAX_PROMPT_TOKENS,
  HISTORY_MAX_MESSAGES,
} from '../constants/chat.constants'
import { DEFAULT_MAX_DOCUMENT_PAGES } from '../constants/documents.constants'

const TRUE_FLAG = 'true'
const FALSE_FLAG = 'false'

const booleanFlag = z.enum([TRUE_FLAG, FALSE_FLAG]).transform((value) => value === TRUE_FLAG)

export enum LlmProviderName {
  OpenAi = 'openai',
  Ollama = 'ollama',
  Fake = 'fake',
}

export enum IngestMode {
  Inline = 'inline',
  Separate = 'separate',
}

export enum NodeEnvironment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

const DEFAULT_MAX_TOTAL_DOCUMENTS = 200
const DEFAULT_MAX_UNZIPPED_BYTES = 52428800
const DEFAULT_MAX_EXTRACTED_CHARS = 1000000
const DEFAULT_DOCUMENT_TTL_DAYS = 7
const DEFAULT_QUERY_RETENTION_DAYS = 30

export const EnvSchema = z
  .object({
    NODE_ENV: z.enum(NodeEnvironment).default(NodeEnvironment.Development),
    API_PORT: z.coerce.number().int().positive(),
    WEB_ORIGIN: z.url(),
    DATABASE_URL: z.string().min(1),
    UPLOAD_DIR: z.string().min(1),
    LLM_PROVIDER: z.enum(LlmProviderName),
    LLM_API_KEY: z.string().default(''),
    LLM_BASE_URL: z.string().default(''),
    OLLAMA_BASE_URL: z.string().default(''),
    PARSER_URL: z.string().default(''),
    INGEST_MODE: z.enum(IngestMode).default(IngestMode.Separate),
    LLM_CHAT_MODEL: z.string().min(1),
    LLM_EMBEDDING_MODEL: z.string().min(1),
    LLM_EMBEDDING_DIMENSIONS: z.coerce.number().int().positive(),
    LLM_TRANSCRIPTION_MODEL: z.string().min(1),
    LLM_PRICE_INPUT_PER_MTOK: z.coerce.number().nonnegative(),
    LLM_PRICE_OUTPUT_PER_MTOK: z.coerce.number().nonnegative(),
    LLM_PRICE_EMBED_PER_MTOK: z.coerce.number().nonnegative(),
    LLM_PRICE_TRANSCRIBE_PER_MINUTE: z.coerce.number().nonnegative(),
    MAX_FILE_BYTES: z.coerce.number().int().positive(),
    MAX_UNZIPPED_BYTES: z.coerce.number().int().positive().default(DEFAULT_MAX_UNZIPPED_BYTES),
    MAX_EXTRACTED_CHARS: z.coerce.number().int().positive().default(DEFAULT_MAX_EXTRACTED_CHARS),
    MAX_DOCUMENT_PAGES: z.coerce.number().int().positive().default(DEFAULT_MAX_DOCUMENT_PAGES),
    MAX_DOCUMENTS: z.coerce.number().int().positive(),
    MAX_TOTAL_DOCUMENTS: z.coerce.number().int().positive().default(DEFAULT_MAX_TOTAL_DOCUMENTS),
    QUERY_RETENTION_DAYS: z.coerce.number().positive().default(DEFAULT_QUERY_RETENTION_DAYS),
    DOCUMENT_TTL_DAYS: z.coerce.number().positive().default(DEFAULT_DOCUMENT_TTL_DAYS),
    CHUNK_SIZE: z.coerce.number().int().positive(),
    CHUNK_OVERLAP: z.coerce.number().int().nonnegative(),
    RETRIEVAL_TOP_K: z.coerce.number().int().positive(),
    MAX_PROMPT_TOKENS: z.coerce.number().int().positive().default(DEFAULT_MAX_PROMPT_TOKENS),
    CHAT_HISTORY_TTL_HOURS: z.coerce.number().positive().default(DEFAULT_CHAT_HISTORY_TTL_HOURS),
    CONTEXT_MESSAGES: z.coerce
      .number()
      .int()
      .min(0)
      .max(HISTORY_MAX_MESSAGES)
      .default(DEFAULT_CONTEXT_MESSAGES),
    MIN_RETRIEVAL_SCORE: z.coerce.number().min(0).max(1),
    MIN_KEYWORD_SCORE: z.coerce.number().min(0).max(1),
    URL_MAX_BYTES: z.coerce.number().int().positive(),
    URL_TIMEOUT_MS: z.coerce.number().int().positive(),
    URL_MAX_REDIRECTS: z.coerce.number().int().nonnegative(),
    AUDIO_MAX_BYTES: z.coerce.number().int().positive(),
    MONTHLY_BUDGET_USD: z.coerce.number().nonnegative(),
    LLM_KILL_SWITCH: booleanFlag,
    PII_MASKING_ENABLED: booleanFlag,
  })
  .refine((env) => env.LLM_PROVIDER !== LlmProviderName.Ollama || env.LLM_BASE_URL !== '', {
    path: ['LLM_BASE_URL'],
    message: 'LLM_BASE_URL is required when LLM_PROVIDER=ollama',
  })

export type AppConfig = z.infer<typeof EnvSchema>
