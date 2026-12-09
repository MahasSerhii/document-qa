import { Injectable } from '@nestjs/common'
import { DocumentStatus } from '../constants/api.enums'
import { RetrievalSource } from '../constants/enums.constants'

import { PgService } from '../services/pg.service'
import type { KeywordQuery } from '../utils/tsquery.util'
import { toVectorLiteral } from '../utils/vector.util'

import type { Candidate } from '../models/retrieval.models'

interface CandidateRow {
  chunk_id: string
  document_id: string
  document_title: string
  content: string
  page: number | null
  score: number
}

const FULL_TEXT_NORMALISATION = 32

const toCandidate = (row: CandidateRow, source: RetrievalSource): Candidate => ({
  chunkId: row.chunk_id,
  documentId: row.document_id,
  documentTitle: row.document_title,
  content: row.content,
  page: row.page,
  vectorScore: source === RetrievalSource.Vector ? row.score : null,
  keywordScore: source === RetrievalSource.Keyword ? row.score : null,
  fusedScore: row.score,
})

@Injectable()
export class RetrievalRepository {
  constructor(private readonly db: PgService) {}

  async searchVector(embedding: number[], limit: number, ownerId: string): Promise<Candidate[]> {
    const rows = await this.db.query<CandidateRow>(
      `SELECT c.id AS chunk_id, c.document_id, d.title AS document_title, c.content, c.page,
              (1 - (c.embedding <=> $1::vector))::float AS score
       FROM chunks c JOIN documents d ON d.id = c.document_id
       LEFT JOIN document_prefs p ON p.document_id = d.id AND p.owner_id = $4
       WHERE d.status = $3 AND COALESCE(p.is_active, d.is_active) AND (d.owner_id = $4 OR d.is_default)
       ORDER BY c.embedding <=> $1::vector
       LIMIT $2`,
      [toVectorLiteral(embedding), limit, DocumentStatus.Ready, ownerId],
    )
    return rows.map((row) => toCandidate(row, RetrievalSource.Vector))
  }

  async searchKeyword(query: KeywordQuery, limit: number, ownerId: string): Promise<Candidate[]> {
    if (!query.stemmed) return []
    const rows = await this.db.query<CandidateRow>(
      `SELECT c.id AS chunk_id, c.document_id, d.title AS document_title, c.content, c.page,
              ts_rank_cd(c.tsv, q.query, $4)::float AS score
       FROM chunks c
       JOIN documents d ON d.id = c.document_id
       LEFT JOIN document_prefs p ON p.document_id = d.id AND p.owner_id = $5
       CROSS JOIN LATERAL (
         SELECT CASE WHEN c.ts_config = 'simple'::regconfig
                     THEN to_tsquery('simple', $6)
                     ELSE to_tsquery(c.ts_config, $1) END AS query
       ) AS q
       WHERE c.tsv @@ q.query AND d.status = $3 AND COALESCE(p.is_active, d.is_active)
         AND (d.owner_id = $5 OR d.is_default)
       ORDER BY score DESC
       LIMIT $2`,
      [query.stemmed, limit, DocumentStatus.Ready, FULL_TEXT_NORMALISATION, ownerId, query.prefix],
    )
    return rows.map((row) => toCandidate(row, RetrievalSource.Keyword))
  }
}
