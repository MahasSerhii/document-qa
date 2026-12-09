export enum UsageKind {
  Embedding = 'embedding',
  Chat = 'chat',
  Transcription = 'transcription',
}

export interface TokenUsage {
  tokensIn: number
  tokensOut: number
}

export interface EmbedResult {
  vectors: number[][]
  tokens: number
}

export interface ChatPrompt {
  system: string
  user: string
}

export interface ChatStream {
  textStream: AsyncIterable<string>
  usage: () => Promise<TokenUsage>
}

export interface TranscribeInput {
  audio: Uint8Array
  language: string
}

export abstract class LlmProvider {
  abstract embed(texts: string[]): Promise<EmbedResult>
  abstract streamChat(prompt: ChatPrompt, signal: AbortSignal): ChatStream
  abstract transcribe(input: TranscribeInput): Promise<string>
}

export interface LlmCallRecord {
  kind: UsageKind
  model: string
  tokensIn: number
  tokensOut: number
  costUsd: number
  latencyMs: number
}
