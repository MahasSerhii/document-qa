import type { Candidate } from '../models/retrieval.models'

export const chunk = (index: number, content: string): Candidate => ({
  chunkId: `chunk-${index}`,
  documentId: 'doc-1',
  documentTitle: 'Handbook',
  content,
  page: index,
  vectorScore: 0.8,
  keywordScore: null,
  fusedScore: 0.03,
})
