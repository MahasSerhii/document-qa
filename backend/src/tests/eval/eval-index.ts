import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { PGlite } from '@electric-sql/pglite'

import { DocumentSourceType, DocumentStatus, RetrievalMode } from '../../constants/api.enums'
import { DEFAULT_DOCUMENT_TEXT } from '../../constants/default-document.content'
import type { Candidate } from '../../models/retrieval.models'
import { DocumentsRepository } from '../../repositories/documents.repository'
import { RetrievalRepository } from '../../repositories/retrieval.repository'
import { chunkPages } from '../../utils/chunker'
import { fuseRankings } from '../../utils/rrf'
import { detectTextSearchConfig } from '../../utils/text-language'
import { buildKeywordQuery } from '../../utils/tsquery.util'
import { createTestDatabase } from '../pglite.helper'
import { EVAL_CORPUS } from './corpus'
import { EVAL_DIMENSIONS, hashEmbedding } from './hash-embedding'

const OWNER = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
export const EVAL_TOP_K = 6
const POOL = EVAL_TOP_K * 3
const CHUNK_OPTIONS = { size: 900, overlap: 150 }

export const MIN_KEYWORD_SCORE = Number(
  /^MIN_KEYWORD_SCORE=(\S+)/m.exec(
    readFileSync(join(__dirname, '..', '..', '..', '..', '.env.example'), 'utf8'),
  )?.[1],
)

export interface EvalSearch {
  candidates: Candidate[]
  relevant: boolean
}

export type Embedder = (texts: string[]) => Promise<number[][]>

export const hashEmbedder: Embedder = async (texts) => texts.map(hashEmbedding)

export interface EvalIndex {
  db: PGlite
  chunkTexts: string[]
  search: (question: string, mode: RetrievalMode, minVectorScore: number) => Promise<EvalSearch>
}

const allDocuments = [{ title: 'About this demo', text: DEFAULT_DOCUMENT_TEXT }, ...EVAL_CORPUS]

export const buildEvalIndex = async (
  embed: Embedder = hashEmbedder,
  dimensions = EVAL_DIMENSIONS,
): Promise<EvalIndex> => {
  const database = await createTestDatabase(dimensions)
  const documents = new DocumentsRepository(database.pg)
  const retrieval = new RetrievalRepository(database.pg)
  const chunkTexts: string[] = []

  for (const source of allDocuments) {
    const created = await documents.create({
      title: source.title,
      sourceType: DocumentSourceType.File,
      sourceRef: `${source.title}.md`,
      ownerId: OWNER,
    })
    if (!created) throw new Error(`not created: ${source.title}`)
    const chunks = chunkPages([{ page: 1, text: source.text }], CHUNK_OPTIONS)
    chunkTexts.push(...chunks.map((chunk) => chunk.content))
    await documents.insertChunks(
      created.id,
      chunks,
      await embed(chunks.map((chunk) => chunk.content)),
      detectTextSearchConfig(source.text),
    )
    await documents.updateStatus(created.id, DocumentStatus.Ready)
  }

  const search: EvalIndex['search'] = async (question, mode, minVectorScore) => {
    const vectorHits =
      mode === RetrievalMode.Keyword
        ? []
        : await retrieval.searchVector((await embed([question]))[0] ?? [], POOL, OWNER)
    const keywordHits =
      mode === RetrievalMode.Vector
        ? []
        : await retrieval.searchKeyword(buildKeywordQuery(question), POOL, OWNER)
    const candidates = fuseRankings([vectorHits, keywordHits], EVAL_TOP_K)
    const relevant = candidates.some(
      (candidate) =>
        (candidate.vectorScore ?? 0) >= minVectorScore ||
        (candidate.keywordScore ?? 0) >= MIN_KEYWORD_SCORE,
    )
    return { candidates, relevant }
  }

  return { db: database.db, chunkTexts, search }
}
