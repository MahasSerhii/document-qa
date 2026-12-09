import { Injectable } from '@nestjs/common'

import type { IngestJob } from '../models/documents.models'
import { PgService } from '../services/pg.service'

@Injectable()
export class IngestJobsRepository {
  constructor(private readonly db: PgService) {}

  async enqueue(job: IngestJob): Promise<void> {
    await this.db.query('INSERT INTO ingest_jobs (document_id, payload) VALUES ($1, $2::jsonb)', [
      job.documentId,
      JSON.stringify(job),
    ])
  }

  async claim(): Promise<IngestJob | null> {
    const row = await this.db.queryOne<{ payload: IngestJob }>(
      `DELETE FROM ingest_jobs
       WHERE id = (SELECT id FROM ingest_jobs ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)
       RETURNING payload`,
    )
    return row?.payload ?? null
  }
}
