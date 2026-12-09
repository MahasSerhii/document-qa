import { Tiktoken } from 'js-tiktoken/lite'
import o200kBase from 'js-tiktoken/ranks/o200k_base'

import type { ChatPrompt } from '../models/llm.models'

const MESSAGE_OVERHEAD_TOKENS = 8

let encoder: Tiktoken | null = null

const encoderOf = (): Tiktoken => {
  encoder ??= new Tiktoken(o200kBase)
  return encoder
}

export const countTokens = (text: string): number => (text ? encoderOf().encode(text).length : 0)

export const countPromptTokens = (prompt: ChatPrompt): number =>
  countTokens(prompt.system) + countTokens(prompt.user) + MESSAGE_OVERHEAD_TOKENS

export const countTexts = (texts: string[]): number =>
  texts.reduce((total, text) => total + countTokens(text), 0)
