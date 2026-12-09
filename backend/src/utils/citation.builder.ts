import type { Citation } from '../api/responses/chat.response'

import type { Candidate } from '../models/retrieval.models'

const MARKER = /\[(\d+)\]/g
const SENTENCE_SPLIT = /(?<=[.!?])\s+|\n+/
const WORD = /[\p{L}\p{N}]{4,}/gu
const MAX_QUOTE_LENGTH = 300
const MIN_SHARED_WORDS = 3
const FALLBACK_SOURCES = 3
const STEM_LENGTH = 5
const MIN_SUPPORT_SHARE = 0.25
const SHORT_SENTENCE_WORDS = 5
const MARKER_TEXT = /\[\d+\]/g
const NUMBER_GROUP_SEPARATOR = /(?<=\d)[\s.,\u00a0](?=\d)/g
const NUMBER = /\d+/g
const IDENTIFIER = /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g

const wordsOf = (text: string): Set<string> => new Set(text.toLowerCase().match(WORD) ?? [])

const overlap = (left: Set<string>, right: Set<string>): number =>
  [...left].filter((word) => right.has(word)).length

const stemsOf = (text: string): Set<string> =>
  new Set((text.toLowerCase().match(WORD) ?? []).map((word) => word.slice(0, STEM_LENGTH)))

const figuresOf = (text: string): string[] => [
  ...(text.replace(NUMBER_GROUP_SEPARATOR, '').match(NUMBER) ?? []),
  ...(text.match(IDENTIFIER) ?? []),
]

const keepsFigures = (claimText: string, passage: string): boolean => {
  const known = new Set(figuresOf(passage))
  return figuresOf(claimText).every((figure) => known.has(figure))
}

export const isSupported = (answerSentence: string, passage: string): boolean => {
  const claimText = answerSentence.replace(MARKER_TEXT, ' ')
  const claim = stemsOf(claimText)
  if (claim.size === 0) return true
  const shared = overlap(claim, stemsOf(passage))
  const needed = claim.size < SHORT_SENTENCE_WORDS ? 1 : 2
  return (
    shared >= needed && shared / claim.size >= MIN_SUPPORT_SHARE && keepsFigures(claimText, passage)
  )
}

const sentenceAround = (answer: string, marker: string): string =>
  answer.split(SENTENCE_SPLIT).find((sentence) => sentence.includes(marker)) ?? answer

const pickQuote = (content: string, answerSentence: string): string => {
  const target = wordsOf(answerSentence)
  const sentences = content.split(SENTENCE_SPLIT).filter(Boolean)
  const best = sentences.reduce<{ text: string; score: number }>(
    (winner, sentence) => {
      const score = overlap(wordsOf(sentence), target)
      return score > winner.score ? { text: sentence, score } : winner
    },
    { text: sentences[0] ?? content, score: -1 },
  )
  return best.text.slice(0, MAX_QUOTE_LENGTH)
}

const toCitation = (index: number, candidate: Candidate, answerSentence: string): Citation => ({
  index,
  chunkId: candidate.chunkId,
  documentId: candidate.documentId,
  documentTitle: candidate.documentTitle,
  page: candidate.page,
  quote: pickQuote(candidate.content, answerSentence),
})

const supportedSentence = (answer: string, content: string): string | null =>
  answer
    .split(SENTENCE_SPLIT)
    .filter((sentence) => overlap(wordsOf(sentence), wordsOf(content)) >= MIN_SHARED_WORDS)
    .find((sentence) => isSupported(sentence, content)) ?? null

const citationsByOverlap = (answer: string, candidates: Candidate[]): Citation[] =>
  candidates.slice(0, FALLBACK_SOURCES).flatMap((candidate, position) => {
    const sentence = supportedSentence(answer, candidate.content)
    return sentence === null ? [] : [toCitation(position + 1, candidate, sentence)]
  })

export const resolveCitations = (answer: string, candidates: Candidate[]): Citation[] => {
  const marked = buildCitations(answer, candidates)
  return marked.length > 0 ? marked : citationsByOverlap(answer, candidates)
}

export const buildCitations = (answer: string, candidates: Candidate[]): Citation[] => {
  const cited = new Set<number>()
  for (const match of answer.matchAll(MARKER)) cited.add(Number(match[1]))

  return [...cited]
    .filter((index) => index >= 1 && index <= candidates.length)
    .map((index) => {
      const candidate = candidates[index - 1]
      if (!candidate) return null
      const sentence = sentenceAround(answer, `[${index}]`)
      return isSupported(sentence, candidate.content)
        ? toCitation(index, candidate, sentence)
        : null
    })
    .filter((citation): citation is Citation => citation !== null)
}
