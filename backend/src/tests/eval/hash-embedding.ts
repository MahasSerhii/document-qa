import { lightStem } from '../../utils/light-stemmer'

export const EVAL_DIMENSIONS = 256

const WORD = /[\p{L}\p{N}]{4,}/gu
const FNV_OFFSET = 2166136261
const FNV_PRIME = 16777619

const bucketOf = (term: string): number => {
  let hash = FNV_OFFSET
  for (const character of term) {
    hash = Math.imul(hash ^ character.charCodeAt(0), FNV_PRIME) >>> 0
  }
  return hash % EVAL_DIMENSIONS
}

export const hashEmbedding = (text: string): number[] => {
  const vector = new Array<number>(EVAL_DIMENSIONS).fill(0)
  for (const term of text.toLowerCase().match(WORD) ?? []) {
    const index = bucketOf(lightStem(term))
    vector[index] = (vector[index] ?? 0) + 1
  }
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0))
  return length === 0 ? vector : vector.map((value) => value / length)
}
