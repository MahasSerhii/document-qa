import { ChatRole } from '../constants/enums.constants'
import { Locale } from '../constants/api.enums'
import type { ChatMessage } from '../models/chat.models'

import {
  buildPrompt,
  latestMessages,
  NOT_FOUND_SENTINEL,
  searchQuery,
  withoutRepeatedQuestion,
} from '../utils/prompt.builder'

import { chunk } from './candidate.fixture'

const keep = (text: string): string => text

describe('buildPrompt', () => {
  it('numbers passages, labels pages and masks personal data', () => {
    const prompt = buildPrompt({
      question: 'Email me at a@b.co?',
      candidates: [chunk(3, 'Contact a@b.co')],
      maskText: (text) => text.replaceAll('a@b.co', '[EMAIL]'),
    })
    expect(prompt.user).toContain('[1] (Handbook, page 3)')
    expect(prompt.user).toContain('Contact [EMAIL]')
    expect(prompt.user).toContain('Question: Email me at [EMAIL]?')
    expect(prompt.system).toContain(NOT_FOUND_SENTINEL)
  })

  it('asks for English by default', () => {
    const prompt = buildPrompt({ question: 'Q', candidates: [chunk(1, 'text')], maskText: keep })
    expect(prompt.system).toContain('Write the answer in English.')
    expect(prompt.system).not.toContain('does not support')
  })

  it("asks for the visitor's language, or an English notice and an English answer", () => {
    const prompt = buildPrompt({
      question: 'Q',
      candidates: [chunk(1, 'text')],
      maskText: keep,
      language: Locale.Cs,
    })
    expect(prompt.system).toContain('Write the answer in Czech')
    expect(prompt.system).toContain(
      'This model does not support Czech, so the answer is in English.',
    )
    expect(prompt.system).toContain(NOT_FOUND_SENTINEL)
  })

  it('asks for a written explanation before citations, not a bare source', () => {
    const prompt = buildPrompt({
      question: 'Що це за застосунок?',
      candidates: [],
      maskText: keep,
      language: Locale.Uk,
    })
    expect(prompt.system).toMatch(/Never answer with only a citation/)
    expect(prompt.system).toMatch(/Ukrainian/)
  })
})

describe('conversation context', () => {
  const history: ChatMessage[] = [
    { role: ChatRole.User, content: 'What is the refund policy?' },
    { role: ChatRole.Assistant, content: 'Refunds take 14 days [1].' },
  ]

  it('puts earlier messages before the passages', () => {
    const prompt = buildPrompt({
      question: 'And for gifts?',
      candidates: [chunk(1, 'Gifts too.')],
      maskText: keep,
      language: Locale.En,
      history,
    })
    expect(prompt.user).toMatch(
      /^Earlier conversation:\nVisitor: What is the refund policy\?\nAssistant: Refunds take 14 days/,
    )
    expect(prompt.user).toContain('Passages:')
  })

  it('adds nothing without history', () => {
    expect(
      buildPrompt({ question: 'Q', candidates: [chunk(1, 'A')], maskText: keep }).user,
    ).toMatch(/^Passages:/)
  })

  it('keeps only the latest messages and none when switched off', () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ role: ChatRole.User, content: `m${i}` }))
    expect(latestMessages(many, 5).map((m) => m.content)).toEqual(['m3', 'm4', 'm5', 'm6', 'm7'])
    expect(latestMessages(many, 0)).toEqual([])
  })

  it('searches a short follow-up together with the previous question', () => {
    expect(searchQuery('And for gifts?', history)).toBe('What is the refund policy? And for gifts?')
    expect(searchQuery('And for gifts?', [])).toBe('And for gifts?')
    expect(
      searchQuery('Explain in detail how the refund policy works for gifts bought abroad', history),
    ).toMatch(/^Explain/)
  })
})

describe('a question asked again', () => {
  const history = [
    { role: ChatRole.User, content: 'What is the refund policy?' },
    { role: ChatRole.Assistant, content: 'Refunds take 14 days.' },
    { role: ChatRole.User, content: 'Who pays shipping?' },
    { role: ChatRole.Assistant, content: 'The customer pays.' },
  ]

  it('drops the earlier turn with the same question so the model answers afresh', () => {
    expect(withoutRepeatedQuestion(history, ' what is the refund POLICY? ')).toEqual(
      history.slice(2),
    )
  })

  it('keeps the history when the question is new', () => {
    expect(withoutRepeatedQuestion(history, 'Anything else?')).toEqual(history)
  })

  it('does not glue a repeated short question to itself for the search', () => {
    expect(searchQuery('Who pays shipping?', history)).toBe('Who pays shipping?')
  })
})
