import { lightStem } from './light-stemmer'

const WORD_PATTERN = /[\p{L}\p{N}]+/gu
const MIN_TERM_LENGTH = 3
const MAX_TERMS = 24

const PREFIX_FROM_LENGTH = 5

const termsOf = (question: string): string[] => {
  const terms = (question.toLowerCase().match(WORD_PATTERN) ?? []).filter(
    (term) => term.length >= MIN_TERM_LENGTH,
  )
  return [...new Set(terms)].slice(0, MAX_TERMS)
}

export interface KeywordQuery {
  stemmed: string
  prefix: string
}

export const buildPrefixTsQuery = (question: string): string =>
  termsOf(question)
    .map((term) => (term.length >= PREFIX_FROM_LENGTH ? `${lightStem(term)}:*` : term))
    .join(' | ')

export const buildKeywordQuery = (question: string): KeywordQuery => ({
  stemmed: buildTsQuery(question),
  prefix: buildPrefixTsQuery(question),
})

export const buildTsQuery = (question: string): string => termsOf(question).join(' | ')
