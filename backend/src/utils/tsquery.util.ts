const WORD_PATTERN = /[\p{L}\p{N}]+/gu
const MIN_TERM_LENGTH = 3
const MAX_TERMS = 24

export const buildTsQuery = (question: string): string => {
  const terms = (question.toLowerCase().match(WORD_PATTERN) ?? []).filter(
    (term) => term.length >= MIN_TERM_LENGTH,
  )
  return [...new Set(terms)].slice(0, MAX_TERMS).join(' | ')
}
