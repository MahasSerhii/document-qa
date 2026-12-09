import type { Candidate } from '../models/retrieval.models'

const RRF_K = 60

export const fuseRankings = (lists: Candidate[][], limit: number): Candidate[] => {
  const merged = new Map<string, Candidate>()
  for (const list of lists) {
    list.forEach((candidate, rank) => {
      const contribution = 1 / (RRF_K + rank + 1)
      const existing = merged.get(candidate.chunkId)
      merged.set(candidate.chunkId, {
        ...(existing ?? candidate),
        vectorScore: existing?.vectorScore ?? candidate.vectorScore,
        keywordScore: existing?.keywordScore ?? candidate.keywordScore,
        fusedScore: (existing?.fusedScore ?? 0) + contribution,
      })
    })
  }
  return [...merged.values()]
    .sort((left, right) => right.fusedScore - left.fusedScore)
    .slice(0, limit)
}
