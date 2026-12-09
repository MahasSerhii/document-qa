import { LlmProvider } from '../models/llm.models'
import type { ChatPrompt, ChatStream, EmbedResult, TokenUsage } from '../models/llm.models'

const WORD_PATTERN = /[\p{L}\p{N}]+/gu
const FIRST_PASSAGE_PATTERN = /\[1\][^\n]*\n([^\n]+)/
const ANSWER_PREFIX = 'According to the documents: '
const MAX_ANSWER_CHARS = 240
const HASH_MULTIPLIER = 31
const FAKE_TRANSCRIPT = 'fake transcript'

const hashWord = (word: string): number => {
  let hash = 0
  for (const char of word) hash = (hash * HASH_MULTIPLIER + char.charCodeAt(0)) >>> 0
  return hash
}

const words = (text: string): string[] => text.toLowerCase().match(WORD_PATTERN) ?? []

export class FakeProvider extends LlmProvider {
  constructor(private readonly dimensions: number) {
    super()
  }

  async embed(texts: string[]): Promise<EmbedResult> {
    const vectors = texts.map((text) => this.embedOne(text))
    return { vectors, tokens: texts.reduce((sum, text) => sum + words(text).length, 0) }
  }

  streamChat(prompt: ChatPrompt): ChatStream {
    const passage = FIRST_PASSAGE_PATTERN.exec(prompt.user)?.[1]?.trim() ?? ''
    const answer = passage
      ? `${ANSWER_PREFIX}${passage.slice(0, MAX_ANSWER_CHARS)} [1]`
      : 'NOT_FOUND'
    const usage: TokenUsage = {
      tokensIn: words(prompt.user).length,
      tokensOut: words(answer).length,
    }
    const pieces = answer.split(/(?<= )/)
    const textStream = (async function* () {
      for (const piece of pieces) yield piece
    })()
    return { textStream, usage: async () => usage }
  }

  async transcribe(): Promise<string> {
    return FAKE_TRANSCRIPT
  }

  private embedOne(text: string): number[] {
    const vector = new Array<number>(this.dimensions).fill(0)
    for (const word of words(text)) vector[hashWord(word) % this.dimensions] += 1
    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1
    return vector.map((value) => value / norm)
  }
}
