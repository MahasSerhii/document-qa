import type { PGlite } from '@electric-sql/pglite'

import { DocumentSourceType, DocumentStatus } from '../constants/api.enums'
import { DocumentsRepository } from '../repositories/documents.repository'
import { QueriesRepository } from '../repositories/queries.repository'
import { RetrievalRepository } from '../repositories/retrieval.repository'
import { createTestDatabase } from './pglite.helper'

const ALICE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const BOB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const CAROL = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

let db: PGlite
let documents: DocumentsRepository
let retrieval: RetrievalRepository
let queries: QueriesRepository
let defaultId = ''

const newDocument = async (ownerId: string, title: string) => {
  const created = await documents.create({
    title,
    sourceType: DocumentSourceType.File,
    sourceRef: `${title}.md`,
    ownerId,
  })
  if (!created) throw new Error('not created')
  await documents.insertChunks(
    created.id,
    [{ content: `${title} pricing details`, page: null, position: 0 }],
    [[1, 0, 0]],
  )
  await documents.updateStatus(created.id, DocumentStatus.Ready)
  return created
}

beforeAll(async () => {
  const database = await createTestDatabase()
  db = database.db
  const pg = database.pg
  documents = new DocumentsRepository(pg)
  retrieval = new RetrievalRepository(pg)
  queries = new QueriesRepository(pg)
  const builtIn = await documents.create({
    title: 'Built-in',
    sourceType: DocumentSourceType.File,
    sourceRef: 'built-in.md',
    ownerId: null,
    isDefault: true,
  })
  defaultId = builtIn?.id ?? ''
  await documents.insertChunks(
    defaultId,
    [{ content: 'built-in pricing guide', page: null, position: 0 }],
    [[0, 1, 0]],
  )
  await documents.updateStatus(defaultId, DocumentStatus.Ready)
})

afterAll(async () => {
  await db.close()
})

describe('document ownership in SQL', () => {
  it('counts only the documents a visitor owns', async () => {
    expect(await documents.countOwned(CAROL)).toBe(0)
    const created = await newDocument(CAROL, 'carol-notes')
    expect(await documents.countOwned(CAROL)).toBe(1)
    await documents.remove(created.id, CAROL)
    expect(await documents.countOwned(null)).toBe(0)
  })

  it('shows each visitor the built-in document and their own files only', async () => {
    const mine = await newDocument(ALICE, 'alice-notes')
    await newDocument(BOB, 'bob-notes')
    const aliceTitles = (await documents.list(ALICE)).map((doc) => doc.title)
    const bobTitles = (await documents.list(BOB)).map((doc) => doc.title)
    expect(aliceTitles).toEqual(['Built-in', 'alice-notes'])
    expect(bobTitles).toEqual(['Built-in', 'bob-notes'])
    expect(await documents.findById(mine.id, BOB)).toBeNull()
    expect(await documents.findPreview(mine.id, BOB)).toBeNull()
    expect((await documents.findPreview(mine.id, ALICE))?.content).toContain('pricing')
  })

  it('lets only the owner change or delete a document', async () => {
    const mine = await newDocument(ALICE, 'alice-private')
    expect(await documents.remove(mine.id, BOB)).toBe(false)
    await documents.updateDescription(mine.id, BOB, 'hacked')
    await documents.setActive(mine.id, BOB, false)
    const after = await documents.findById(mine.id, ALICE)
    expect(after?.description).toBeNull()
    expect(after?.isActive).toBe(true)
    expect(await documents.remove(defaultId, ALICE)).toBe(false)
    expect(await documents.remove(mine.id, ALICE)).toBe(true)
  })

  it('switches documents on and off per visitor, the built-in one included', async () => {
    await documents.setActive(defaultId, ALICE, false)
    const alice = (await documents.list(ALICE)).find((doc) => doc.isDefault)
    const bob = (await documents.list(BOB)).find((doc) => doc.isDefault)
    expect(alice?.isActive).toBe(false)
    expect(bob?.isActive).toBe(true)
    await documents.setActive(defaultId, ALICE, true)
    expect((await documents.list(ALICE)).find((doc) => doc.isDefault)?.isActive).toBe(true)
  })

  it('searches only the visitor documents and the active built-in one', async () => {
    const titles = async (owner: string) =>
      (await retrieval.searchVector([1, 0, 0], 10, owner)).map((hit) => hit.documentTitle).sort()
    const keyword = async (owner: string) =>
      (await retrieval.searchKeyword({ stemmed: 'pricing', prefix: 'pric:*' }, 10, owner))
        .map((hit) => hit.documentTitle)
        .sort()
    expect(await titles(ALICE)).toEqual(['Built-in', 'alice-notes'])
    expect(await titles(BOB)).toEqual(['Built-in', 'bob-notes'])
    expect(await keyword(BOB)).toEqual(['Built-in', 'bob-notes'])
    await documents.setActive(defaultId, BOB, false)
    expect(await titles(BOB)).toEqual(['bob-notes'])
    expect(await keyword(BOB)).toEqual(['bob-notes'])
    expect(await titles(ALICE)).toContain('Built-in')
  })

  it('enforces the per-visitor and the total quota in one statement', async () => {
    const make = (owner: string, limits: { perOwner: number; total: number }) =>
      documents.create(
        {
          title: 'q',
          sourceType: DocumentSourceType.Url,
          sourceRef: 'https://x.test',
          ownerId: owner,
        },
        limits,
      )
    const carol = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
    expect(await make(carol, { perOwner: 1, total: 100 })).not.toBeNull()
    expect(await make(carol, { perOwner: 1, total: 100 })).toBeNull()
    const dave = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    expect(await make(dave, { perOwner: 5, total: 1 })).toBeNull()
  })

  it('keeps stored answers private to their visitor', async () => {
    const id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
    await queries.insert({
      id,
      ownerId: ALICE,
      question: 'q',
      mode: 'hybrid',
      answer: 'a',
      outcome: 'answered',
      citations: [],
      chunkIds: [],
      scores: [],
      usage: { tokensIn: 1, tokensOut: 1, costUsd: 0, latencyMs: 1, model: 'm' },
    } as never)
    expect(await queries.findById(id, ALICE)).not.toBeNull()
    expect(await queries.findById(id, BOB)).toBeNull()
  })

  it('removes expired and orphaned documents and marks stuck ones failed', async () => {
    const old = await newDocument(ALICE, 'old-one')
    await db.query("UPDATE documents SET created_at = now() - interval '10 days' WHERE id = $1", [
      old.id,
    ])
    const stuck = await documents.create({
      title: 'stuck',
      sourceType: DocumentSourceType.Url,
      sourceRef: 'https://y.test',
      ownerId: BOB,
    })
    await db.query("UPDATE documents SET created_at = now() - interval '2 hours' WHERE id = $1", [
      stuck?.id,
    ])
    expect(await documents.failStuck(30, 'interrupted')).toBe(1)
    expect((await documents.findById(stuck?.id ?? '', BOB))?.status).toBe(DocumentStatus.Failed)
    expect(await documents.removeExpired(7, 60)).toBe(1)
    expect(await documents.findById(old.id, ALICE)).toBeNull()
    expect(await documents.findById(defaultId, ALICE)).not.toBeNull()
    expect(await queries.removeOlderThan(30)).toBe(0)
  })
})
