import type { Citation } from '../api/responses/chat.response'

import type { Candidate } from '../models/retrieval.models'

const MARKER = /\[(\d+)\]/g
const SENTENCE_SPLIT = /(?<=[.!?])\s+|\n+/
const WORD = /[\p{L}\p{N}]{4,}/gu
const MAX_QUOTE_LENGTH = 300
const MIN_SHARED_WORDS = 3
const FALLBACK_SOURCES = 3

const wordsOf = (text: string): Set<string> => new Set(text.toLowerCase().match(WORD) ?? [])

const overlap = (left: Set<string>, right: Set<string>): number =>
  [...left].filter((word) => right.has(word)).length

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

const citationsByOverlap = (answer: string, candidates: Candidate[]): Citation[] => {
  const answerWords = wordsOf(answer)
  return candidates
    .slice(0, FALLBACK_SOURCES)
    .map((candidate, position) => ({
      candidate,
      position,
      shared: overlap(answerWords, wordsOf(candidate.content)),
    }))
    .filter(({ shared }) => shared >= MIN_SHARED_WORDS)
    .map(({ candidate, position }) => toCitation(position + 1, candidate, answer))
}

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
      return toCitation(index, candidate, sentenceAround(answer, `[${index}]`))
    })
    .filter((citation): citation is Citation => citation !== null)
}
