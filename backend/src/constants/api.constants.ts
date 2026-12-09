export const QUESTION_MAX_LENGTH = 500
export const URL_MAX_LENGTH = 2048
export const DOCUMENT_DESCRIPTION_MAX_LENGTH = 200
export const MODEL_NAME_MAX_LENGTH = 100
export const MAX_AUDIO_SECONDS = 30
export const HTTP_PROTOCOLS = ['http:', 'https:']
export const LOCAL_HOST = '127.0.0.1'
export const SESSION_HEADER = 'x-session-id'
export const LLM_API_KEY_HEADER = 'x-llm-api-key'

export const API_ROUTES = {
  documents: '/api/documents',
  documentsUrl: '/api/documents/url',
  chat: '/api/chat',
  chatHistory: '/api/chat/history',
  queries: '/api/queries',
  voiceTranscribe: '/api/voice/transcribe',
  models: '/api/models',
  modelsList: '/api/models/list',
  usage: '/api/usage',
  health: '/api/health',
} as const
