import type { PGlite } from '@electric-sql/pglite'

import { DocumentSourceType } from '../constants/api.enums'
import { IngestMode } from '../config/env.schema'
import type { AppConfig } from '../config/env.schema'
import { IngestJobKind } from '../models/documents.models'
import type { IngestJob } from '../models/documents.models'
import { DocumentsRepository } from '../repositories/documents.repository'
import { IngestJobsRepository } from '../repositories/ingest-jobs.repository'
import { IngestionWorker } from '../services/ingestion.worker'
import type { AppLogger } from '../services/app-logger.service'
import type { IngestionPipeline } from '../services/ingestion.pipeline'
import { createTestDatabase } from './pglite.helper'

const OWNER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

let db: PGlite
let documents: DocumentsRepository
let jobs: IngestJobsRepository

const newJob = async (name: string): Promise<IngestJob> => {
  const document = await documents.create({
    title: name,
    sourceType: DocumentSourceType.File,
    sourceRef: `${name}.md`,
    ownerId: OWNER,
  })
  if (!document) throw new Error('not created')
  return { kind: IngestJobKind.Url, documentId: document.id, url: `https://example.com/${name}` }
}

beforeAll(async () => {
  const database = await createTestDatabase()
  db = database.db
  documents = new DocumentsRepository(database.pg)
  jobs = new IngestJobsRepository(database.pg)
})

afterAll(async () => {
  await db.close()
})

describe('ingestion queue in SQL', () => {
  it('hands out each job once, oldest first, then reports an empty queue', async () => {
    const first = await newJob('first')
    const second = await newJob('second')
    await jobs.enqueue(first)
    await jobs.enqueue(second)
    expect(await jobs.claim()).toEqual(first)
    expect(await jobs.claim()).toEqual(second)
    expect(await jobs.claim()).toBeNull()
  })

  it('never hands the same job to two workers at once', async () => {
    const job = await newJob('shared')
    await jobs.enqueue(job)
    const claims = await Promise.all([jobs.claim(), jobs.claim(), jobs.claim()])
    expect(claims.filter(Boolean)).toHaveLength(1)
  })

  it('drops the job together with its document', async () => {
    const job = await newJob('gone')
    await jobs.enqueue(job)
    await documents.remove(job.documentId, OWNER)
    expect(await jobs.claim()).toBeNull()
  })

  it('worker runs every queued job and survives a failing one', async () => {
    const a = await newJob('a')
    const b = await newJob('b')
    await jobs.enqueue(a)
    await jobs.enqueue(b)
    const seen: string[] = []
    const pipeline = {
      run: async (job: IngestJob) => {
        seen.push(job.documentId)
        if (job.documentId === a.documentId) throw new Error('boom')
      },
    } as unknown as IngestionPipeline
    const logger = { error: vi.fn() } as unknown as AppLogger
    await new IngestionWorker(jobs, pipeline, logger, {
      INGEST_MODE: IngestMode.Inline,
    } as AppConfig).poll()
    expect(seen).toEqual([a.documentId, b.documentId])
    expect(logger.error).toHaveBeenCalledTimes(1)
  })
})
