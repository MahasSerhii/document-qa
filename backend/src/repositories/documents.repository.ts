import { Injectable } from '@nestjs/common'
import { DocumentSourceType, DocumentStatus } from '../constants/api.enums'
import type { DocumentDto, DocumentPreview } from '../api/responses/document.response'

import { TextSearchConfig } from '../utils/text-language'
import { toVectorLiteral } from '../utils/vector.util'
import { PgService } from '../services/pg.service'

import type { TextChunk } from '../models/documents.models'

interface DocumentRow {
  id: string
  title: string
  source_type: DocumentSourceType
  source_ref: string
  status: DocumentStatus
  error_message: string | null
  description: string | null
  is_default: boolean
  is_active: boolean
  chunk_count: number
  created_at: Date
}

interface PreviewRow extends Pick<DocumentRow, 'id' | 'title' | 'source_type' | 'source_ref'> {
  content: string
}

const VISIBLE_TO_OWNER = '(d.owner_id = $1 OR d.is_default)'

const selectDocument = `
  SELECT d.id, d.title, d.source_type, d.source_ref, d.status, d.error_message, d.description,
         d.is_default, d.created_at, COALESCE(p.is_active, d.is_active) AS is_active,
         (SELECT COUNT(*)::int FROM chunks c WHERE c.document_id = d.id) AS chunk_count
  FROM documents d
  LEFT JOIN document_prefs p ON p.document_id = d.id AND p.owner_id = $1`

const NO_OWNER = '00000000-0000-0000-0000-000000000000'
const SECONDS_PER_DAY = 86400
const SECONDS_PER_MINUTE = 60
const DEFAULT_OR_OWNED = '(d.is_default OR d.owner_id = $2::uuid)'

const PREVIEW_SELECT = `
  SELECT d.id, d.title, d.source_type, d.source_ref,
         COALESCE(d.content,
           (SELECT string_agg(c.content, E'\n\n' ORDER BY c.position) FROM chunks c WHERE c.document_id = d.id),
           '') AS content
  FROM documents d`

const toSource = (row: PreviewRow | DocumentRow) => ({
  id: row.id,
  title: row.title,
  sourceType: row.source_type,
  sourceRef: row.source_ref,
})

const toDto = (row: DocumentRow): DocumentDto => ({
  ...toSource(row),
  status: row.status,
  errorMessage: row.error_message,
  description: row.description,
  isDefault: row.is_default,
  isActive: row.is_active,
  chunkCount: row.chunk_count,
  createdAt: row.created_at.toISOString(),
})

export interface NewDocument {
  title: string
  sourceType: DocumentSourceType
  sourceRef: string
  ownerId: string | null
  isDefault?: boolean
}

export interface DocumentLimits {
  perOwner: number
  total: number
}

@Injectable()
export class DocumentsRepository {
  constructor(private readonly db: PgService) {}

  async create(input: NewDocument, limits?: DocumentLimits): Promise<DocumentDto | null> {
    const row = await this.db.queryOne<{ id: string }>(
      `INSERT INTO documents (title, source_type, source_ref, status, is_default, owner_id)
       SELECT $1::text, $2::text, $3::text, $4::text, $5::boolean, $6::uuid
       WHERE $7::int IS NULL OR (
         (SELECT COUNT(*) FROM documents WHERE owner_id = $6::uuid) < $7
         AND (SELECT COUNT(*) FROM documents WHERE NOT is_default) < $8)
       RETURNING id`,
      [
        input.title,
        input.sourceType,
        input.sourceRef,
        DocumentStatus.Pending,
        input.isDefault ?? false,
        input.ownerId,
        limits?.perOwner ?? null,
        limits?.total ?? null,
      ],
    )
    return row ? this.findById(row.id, input.ownerId ?? NO_OWNER) : null
  }

  async findById(id: string, ownerId: string): Promise<DocumentDto | null> {
    const row = await this.db.queryOne<DocumentRow>(
      `${selectDocument} WHERE d.id = $2 AND ${VISIBLE_TO_OWNER}`,
      [ownerId, id],
    )
    return row ? toDto(row) : null
  }

  async countOwned(ownerId: string | null): Promise<number> {
    if (!ownerId) return 0
    const row = await this.db.queryOne<{ total: number }>(
      'SELECT COUNT(*)::int AS total FROM documents WHERE owner_id = $1::uuid',
      [ownerId],
    )
    return row?.total ?? 0
  }

  async list(ownerId: string): Promise<DocumentDto[]> {
    const rows = await this.db.query<DocumentRow>(
      `${selectDocument} WHERE ${VISIBLE_TO_OWNER} ORDER BY d.is_default DESC, d.created_at DESC`,
      [ownerId],
    )
    return rows.map(toDto)
  }

  async findDefault(): Promise<DocumentDto | null> {
    const row = await this.db.queryOne<DocumentRow>(`${selectDocument} WHERE d.is_default`, [
      NO_OWNER,
    ])
    return row ? toDto(row) : null
  }

  async updateStatus(
    id: string,
    status: DocumentStatus,
    errorMessage: string | null = null,
  ): Promise<void> {
    await this.db.query('UPDATE documents SET status = $2, error_message = $3 WHERE id = $1', [
      id,
      status,
      errorMessage,
    ])
  }

  async updateDescription(id: string, ownerId: string, description: string | null): Promise<void> {
    await this.db.query(
      'UPDATE documents SET description = $3 WHERE id = $1 AND owner_id = $2 AND NOT is_default',
      [id, ownerId, description],
    )
  }

  async setActive(id: string, ownerId: string, active: boolean): Promise<void> {
    await this.db.query(
      `INSERT INTO document_prefs (owner_id, document_id, is_active)
       SELECT $2::uuid, d.id, $3::boolean FROM documents d WHERE d.id = $1 AND ${DEFAULT_OR_OWNED}
       ON CONFLICT (owner_id, document_id) DO UPDATE SET is_active = EXCLUDED.is_active`,
      [id, ownerId, active],
    )
  }

  async setContent(id: string, content: string): Promise<void> {
    await this.db.query('UPDATE documents SET content = $2 WHERE id = $1', [id, content])
  }

  async findPreview(id: string, ownerId: string): Promise<DocumentPreview | null> {
    const row = await this.db.queryOne<PreviewRow>(
      `${PREVIEW_SELECT} WHERE d.id = $2 AND ${VISIBLE_TO_OWNER}`,
      [ownerId, id],
    )
    return row ? { ...toSource(row), content: row.content } : null
  }

  async findStoredContent(id: string): Promise<string | null> {
    const row = await this.db.queryOne<PreviewRow>(`${PREVIEW_SELECT} WHERE d.id = $1`, [id])
    return row ? row.content : null
  }

  async updateTitle(id: string, title: string): Promise<void> {
    await this.db.query('UPDATE documents SET title = $2 WHERE id = $1', [id, title])
  }

  async remove(id: string, ownerId: string): Promise<boolean> {
    const rows = await this.db.query<{ id: string }>(
      'DELETE FROM documents WHERE id = $1 AND owner_id = $2 AND NOT is_default RETURNING id',
      [id, ownerId],
    )
    return rows.length > 0
  }

  async removeDefault(id: string): Promise<void> {
    await this.db.query('DELETE FROM documents WHERE id = $1 AND is_default', [id])
  }

  async removeExpired(ownerTtlDays: number, orphanMinutes: number): Promise<number> {
    const rows = await this.db.query<{ id: string }>(
      `DELETE FROM documents
       WHERE NOT is_default AND (
         (owner_id IS NOT NULL AND created_at < now() - make_interval(secs => $1))
         OR (owner_id IS NULL AND created_at < now() - make_interval(secs => $2)))
       RETURNING id`,
      [ownerTtlDays * SECONDS_PER_DAY, orphanMinutes * SECONDS_PER_MINUTE],
    )
    return rows.length
  }

  async failStuck(minutes: number, message: string): Promise<number> {
    const rows = await this.db.query<{ id: string }>(
      `UPDATE documents SET status = $1, error_message = $2
       WHERE status IN ($3, $4) AND created_at < now() - make_interval(secs => $5)
       RETURNING id`,
      [
        DocumentStatus.Failed,
        message,
        DocumentStatus.Pending,
        DocumentStatus.Processing,
        minutes * SECONDS_PER_MINUTE,
      ],
    )
    return rows.length
  }

  async insertChunks(
    documentId: string,
    chunks: TextChunk[],
    embeddings: number[][],
    searchConfig: TextSearchConfig = TextSearchConfig.English,
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO chunks (document_id, content, page, position, embedding, ts_config, tsv)
       SELECT $1::uuid, t.content, t.page, t.position, t.embedding::vector, $6::regconfig,
              to_tsvector($6::regconfig, t.content)
       FROM unnest($2::text[], $3::int[], $4::int[], $5::text[]) AS t(content, page, position, embedding)`,
      [
        documentId,
        chunks.map((chunk) => chunk.content),
        chunks.map((chunk) => chunk.page),
        chunks.map((chunk) => chunk.position),
        embeddings.map(toVectorLiteral),
        searchConfig,
      ],
    )
  }
}
