import { Locale } from '../constants/api.enums'
import type { Candidate } from '../models/retrieval.models'
import { fitPrompt } from '../utils/prompt.builder'
import { countPromptTokens, countTexts, countTokens } from '../utils/token-counter'

const candidate = (index: number, words: number): Candidate => ({
  chunkId: `c${index}`,
  documentId: 'd1',
  documentTitle: 'Doc',
  content: Array.from({ length: words }, (_, word) => `word${word}`).join(' '),
  page: null,
  vectorScore: 0.9,
  keywordScore: null,
  fusedScore: 0.9,
})

const input = (candidates: Candidate[]) => ({
  question: 'What is the plan?',
  candidates,
  maskText: (text: string) => text,
  language: Locale.En,
})

describe('countTokens', () => {
  it('counts tokens with the o200k encoding', () => {
    expect(countTokens('')).toBe(0)
    expect(countTokens('hello world')).toBe(2)
    expect(countTokens('Hello, world!')).toBe(4)
  })

  it('counts non-English text too, and more for long text', () => {
    expect(countTokens('Příliš žluťoučký kůň')).toBeGreaterThan(3)
    expect(countTokens('word '.repeat(200))).toBeGreaterThan(countTokens('word '.repeat(20)))
  })

  it('adds up several texts and prompts with a small overhead', () => {
    expect(countTexts(['hello world', 'hello world'])).toBe(4)
    expect(countPromptTokens({ system: 'hello world', user: 'hello world' })).toBeGreaterThan(4)
  })
})

describe('fitPrompt', () => {
  const candidates = [candidate(1, 300), candidate(2, 300), candidate(3, 300)]

  it('keeps everything when the prompt fits', () => {
    const fitted = fitPrompt(input(candidates), 100000)
    expect(fitted.passagesUsed).toBe(3)
    expect(fitted.tokens).toBeLessThanOrEqual(100000)
  })

  it('drops the lowest ranked passages first when the prompt is too large', () => {
    const full = fitPrompt(input(candidates), 100000).tokens
    const fitted = fitPrompt(input(candidates), Math.floor(full * 0.7))
    expect(fitted.passagesUsed).toBeLessThan(3)
    expect(fitted.prompt.user).toContain('[1]')
    expect(fitted.prompt.user).not.toContain('[3]')
  })

  it('drops the oldest conversation messages before any passage', () => {
    const history = [
      { role: 'user', content: 'old question '.repeat(200) },
      { role: 'assistant', content: 'old answer '.repeat(200) },
    ] as never
    const withHistory = fitPrompt({ ...input(candidates), history }, 100000)
    const fitted = fitPrompt({ ...input(candidates), history }, withHistory.tokens - 400)
    expect(fitted.historyUsed).toBeLessThan(2)
    expect(fitted.passagesUsed).toBe(3)
  })

  it('always keeps at least one passage', () => {
    const fitted = fitPrompt(input(candidates), 10)
    expect(fitted.passagesUsed).toBe(1)
  })
})
