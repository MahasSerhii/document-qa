export interface Candidate {
  chunkId: string
  documentId: string
  documentTitle: string
  content: string
  page: number | null
  vectorScore: number | null
  keywordScore: number | null
  fusedScore: number
}

export interface RetrievalResult {
  candidates: Candidate[]
  topRelevance: number
  embeddingTokens: number
  embeddingCostUsd: number
}
