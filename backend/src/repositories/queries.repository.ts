import { Injectable } from '@nestjs/common'
import type { QueryDto, RetrievedChunk } from '../api/responses/chat.response'

import { PgService } from '../services/pg.service'
import type { ChunkRow, NewQuery, QueryRow } from '../models/query.models'

const SECONDS_PER_DAY = 86400

@Injectable()
export class QueriesRepository {
  constructor(private readonly db: PgService) {}

  async insert(query: NewQuery): Promise<void> {
    await this.db.query(
      `INSERT INTO queries (id, owner_id, question, mode, answer, outcome, citations, retrieved_chunk_ids,
                            retrieved_scores, tokens_in, tokens_out, cost_usd, latency_ms, model)
       VALUES ($1, $14, $2, $3, $4, $5, $6::jsonb, $7::uuid[], $8::float8[], $9, $10, $11, $12, $13)`,
      [
        query.id,
        query.question,
        query.mode,
        query.answer,
        query.outcome,
        JSON.stringify(query.citations),
        query.chunkIds,
        query.scores,
        query.usage.tokensIn,
        query.usage.tokensOut,
        query.usage.costUsd,
        query.usage.latencyMs,
        query.usage.model,
        query.ownerId,
      ],
    )
  }

  async findById(id: string, ownerId: string): Promise<QueryDto | null> {
    const row = await this.db.queryOne<QueryRow>(
      'SELECT * FROM queries WHERE id = $1 AND owner_id = $2',
      [id, ownerId],
    )
    if (!row) return null
    const chunks = await this.db.query<ChunkRow>(
      'SELECT id, document_id, content, page FROM chunks WHERE id = ANY($1::uuid[])',
      [row.retrieved_chunk_ids],
    )
    return {
      id: row.id,
      question: row.question,
      mode: row.mode,
      answer: row.answer,
      outcome: row.outcome,
      citations: row.citations,
      retrievedChunks: this.orderChunks(row, chunks),
      usage: {
        tokensIn: row.tokens_in,
        tokensOut: row.tokens_out,
        costUsd: row.cost_usd,
        latencyMs: row.latency_ms,
        model: row.model,
      },
      createdAt: row.created_at.toISOString(),
    }
  }

  async removeOlderThan(days: number): Promise<number> {
    const rows = await this.db.query<{ id: string }>(
      'DELETE FROM queries WHERE created_at < now() - make_interval(secs => $1) RETURNING id',
      [days * SECONDS_PER_DAY],
    )
    return rows.length
  }

  private orderChunks(row: QueryRow, chunks: ChunkRow[]): RetrievedChunk[] {
    const byId = new Map(chunks.map((chunk) => [chunk.id, chunk]))
    return row.retrieved_chunk_ids.flatMap((chunkId, index) => {
      const chunk = byId.get(chunkId)
      const score = row.retrieved_scores[index] ?? 0
      return chunk
        ? [
            {
              chunkId,
              documentId: chunk.document_id,
              content: chunk.content,
              page: chunk.page,
              score,
            },
          ]
        : []
    })
  }
}
