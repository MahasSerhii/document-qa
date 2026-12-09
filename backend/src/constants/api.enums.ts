export enum DocumentStatus {
  Pending = 'pending',
  Processing = 'processing',
  Ready = 'ready',
  Failed = 'failed',
}

export enum DocumentSourceType {
  File = 'file',
  Url = 'url',
}

export enum LlmProviderId {
  Server = 'server',
  Ollama = 'ollama',
  OpenAi = 'openai',
  Anthropic = 'anthropic',
  Custom = 'custom',
}

export enum RetrievalMode {
  Keyword = 'keyword',
  Vector = 'vector',
  Hybrid = 'hybrid',
}

export enum AnswerOutcome {
  Answered = 'answered',
  Refused = 'refused',
}

export enum StreamEventType {
  Meta = 'meta',
  Delta = 'token',
  Citations = 'citations',
  Done = 'done',
  Error = 'error',
}

export enum Locale {
  En = 'en',
  Uk = 'uk',
  Cs = 'cs',
  De = 'de',
}

export enum ErrorCode {
  ValidationFailed = 'VALIDATION_FAILED',
  DocumentNotFound = 'DOCUMENT_NOT_FOUND',
  DocumentProtected = 'DOCUMENT_PROTECTED',
  QueryNotFound = 'QUERY_NOT_FOUND',
  UnsupportedFileType = 'UNSUPPORTED_FILE_TYPE',
  FileTooLarge = 'FILE_TOO_LARGE',
  TooManyDocuments = 'TOO_MANY_DOCUMENTS',
  CapacityReached = 'CAPACITY_REACHED',
  IngestionFailed = 'INGESTION_FAILED',
  UrlBlocked = 'URL_BLOCKED',
  UrlFetchFailed = 'URL_FETCH_FAILED',
  BudgetExceeded = 'BUDGET_EXCEEDED',
  LlmDisabled = 'LLM_DISABLED',
  LlmFailed = 'LLM_FAILED',
  AudioInvalid = 'AUDIO_INVALID',
  Internal = 'INTERNAL_ERROR',
}
