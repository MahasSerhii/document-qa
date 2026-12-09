import { HttpStatus } from '@nestjs/common'

import { DocumentSourceType, DocumentStatus, ErrorCode } from '../constants/api.enums'
import type { DocumentDto } from '../api/responses/document.response'

import {
  DocumentNotFoundException,
  DocumentProtectedException,
  CapacityReachedException,
  TooManyDocumentsException,
} from '../exceptions'
import type { AppConfig } from '../config/env.schema'

import { DEFAULT_DOCUMENT_TEXT } from '../constants/default-document.content'
import { DefaultDocumentService } from '../services/default-document.service'
import type { DocumentsRepository } from '../repositories/documents.repository'
import { DocumentsService } from '../services/documents.service'
import type { IngestionPipeline } from '../services/ingestion.pipeline'

const document = (overrides: Partial<DocumentDto> = {}): DocumentDto => ({
  id: 'd1',
  title: 'Doc',
  sourceType: DocumentSourceType.File,
  sourceRef: 'doc.md',
  status: DocumentStatus.Ready,
  errorMessage: null,
  description: null,
  isDefault: false,
  isActive: true,
  chunkCount: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const OWNER = '11111111-1111-4111-8111-111111111111'

const repository = (stored: DocumentDto | null, content = 'Full text') => {
  const calls = {
    removed: [] as string[],
    described: [] as (string | null)[],
    active: [] as boolean[],
  }
  const fake = {
    findById: async () => stored,
    findDefault: async () => stored,
    remove: async (id: string) => {
      calls.removed.push(id)
      return true
    },
    removeDefault: async (id: string) => {
      calls.removed.push(id)
    },
    findStoredContent: async () => (stored ? content : null),
    findPreview: async () =>
      stored && {
        id: stored.id,
        title: stored.title,
        sourceType: stored.sourceType,
        sourceRef: stored.sourceRef,
        content,
      },
    setActive: async (_id: string, _owner: string, active: boolean) => {
      calls.active.push(active)
    },
    updateDescription: async (_id: string, _owner: string, description: string | null) => {
      calls.described.push(description)
    },
    create: async () => document({ id: 'new', isDefault: true, status: DocumentStatus.Pending }),
  } as unknown as DocumentsRepository
  return { fake, calls }
}

const serviceWith = (stored: DocumentDto | null) => {
  const { fake, calls } = repository(stored)
  const service = new DocumentsService(fake, {} as never, {} as AppConfig)
  return { service, calls }
}

describe('DocumentsService protection and descriptions', () => {
  it('refuses to delete or describe the built-in document', async () => {
    const { service, calls } = serviceWith(document({ isDefault: true }))
    await expect(service.remove(OWNER, 'd1')).rejects.toBeInstanceOf(DocumentProtectedException)
    await expect(service.updateDescription(OWNER, 'd1', 'x')).rejects.toBeInstanceOf(
      DocumentProtectedException,
    )
    expect(calls.removed).toEqual([])
    expect(calls.described).toEqual([])
  })

  it('reports a missing document, which is also what a foreign document looks like', async () => {
    const { service } = serviceWith(null)
    await expect(service.remove(OWNER, 'nope')).rejects.toBeInstanceOf(DocumentNotFoundException)
  })

  it('switches any document on or off, the built-in one included', async () => {
    const { service, calls } = serviceWith(document({ isDefault: true }))
    await service.setActive(OWNER, 'd1', false)
    await service.setActive(OWNER, 'd1', true)
    expect(calls.active).toEqual([false, true])
  })

  it('returns the full text of a document for the preview, and reports a missing one', async () => {
    const found = serviceWith(document())
    expect((await found.service.preview(OWNER, 'd1')).content).toBe('Full text')
    await expect(serviceWith(null).service.preview(OWNER, 'nope')).rejects.toBeInstanceOf(
      DocumentNotFoundException,
    )
  })

  it('reports a missing document when switching', async () => {
    const { service } = serviceWith(null)
    await expect(service.setActive(OWNER, 'nope', false)).rejects.toBeInstanceOf(
      DocumentNotFoundException,
    )
  })

  it('stores a description and clears it when empty', async () => {
    const { service, calls } = serviceWith(document())
    await service.updateDescription(OWNER, 'd1', 'About prices')
    await service.updateDescription(OWNER, 'd1', '')
    expect(calls.described).toEqual(['About prices', null])
  })
})

describe('DocumentsService limits', () => {
  const config = {
    MAX_DOCUMENTS: 2,
    MAX_TOTAL_DOCUMENTS: 10,
    UPLOAD_DIR: '/tmp/dqa-test-uploads',
  } as AppConfig

  const fullRepository = (owned: number, limits: unknown[] = []) =>
    ({
      create: async (_input: unknown, given: unknown) => {
        limits.push(given)
        return null
      },
      countOwned: async () => owned,
    }) as unknown as DocumentsRepository

  it('tells the visitor their own limit is reached when they hold the maximum', async () => {
    const limits: unknown[] = []
    const service = new DocumentsService(fullRepository(2, limits), {} as never, config)
    await expect(service.acceptUrl(OWNER, 'https://example.com/a')).rejects.toBeInstanceOf(
      TooManyDocumentsException,
    )
    expect(limits).toEqual([{ perOwner: 2, total: 10 }])
  })

  it('reports a full server, not a personal limit, when the visitor is under their maximum', async () => {
    const service = new DocumentsService(fullRepository(1), {} as never, config)
    const error = await service.acceptUrl(OWNER, 'https://example.com/a').catch((cause) => cause)
    expect(error).toBeInstanceOf(CapacityReachedException)
    expect(error.code).toBe(ErrorCode.CapacityReached)
    expect(error.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE)
  })

  it('removes the row again when the job cannot be queued', async () => {
    const removed: string[] = []
    const fake = {
      create: async () => document({ id: 'new' }),
      remove: async (id: string) => void removed.push(id),
    } as unknown as DocumentsRepository
    const jobs = { enqueue: async () => Promise.reject(new Error('queue down')) }
    const service = new DocumentsService(fake, jobs as never, config)
    await expect(service.acceptUrl(OWNER, 'https://example.com/a')).rejects.toThrow('queue down')
    expect(removed).toEqual(['new'])
  })
})

describe('DefaultDocumentService', () => {
  const config = { UPLOAD_DIR: '/tmp/dqa-test-uploads' } as AppConfig
  const logger = { warn: () => undefined } as never

  const run = async (stored: DocumentDto | null, content = DEFAULT_DOCUMENT_TEXT) => {
    const { fake, calls } = repository(stored, content)
    const ran: string[] = []
    const pipeline = { run: async (job: { documentId: string }) => void ran.push(job.documentId) }
    await new DefaultDocumentService(
      fake,
      pipeline as unknown as IngestionPipeline,
      logger,
      config,
    ).ensure()
    return { calls, ran }
  }

  it('creates and indexes the document when it is missing', async () => {
    expect((await run(null)).ran).toEqual(['new'])
  })

  it('leaves an up-to-date document alone, even if its line breaks differ', async () => {
    expect((await run(document({ isDefault: true }))).ran).toEqual([])
    const reflowed = DEFAULT_DOCUMENT_TEXT.replace(/\n/g, '\r\n')
    expect((await run(document({ isDefault: true }), reflowed)).ran).toEqual([])
  })

  it('leaves a document that is still being indexed alone', async () => {
    const pending = document({ isDefault: true, status: DocumentStatus.Processing })
    expect((await run(pending, 'old text')).ran).toEqual([])
  })

  it('replaces an outdated document', async () => {
    const { calls, ran } = await run(document({ isDefault: true }), 'old text')
    expect(calls.removed).toEqual(['d1'])
    expect(ran).toEqual(['new'])
  })

  it('retries after a failed attempt by replacing the broken document', async () => {
    const { calls, ran } = await run(document({ isDefault: true, status: DocumentStatus.Failed }))
    expect(calls.removed).toEqual(['d1'])
    expect(ran).toEqual(['new'])
  })
})
