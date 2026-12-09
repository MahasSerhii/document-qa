import type { PGlite } from '@electric-sql/pglite'

import { DocumentSourceType, DocumentStatus } from '../constants/api.enums'
import { DocumentsRepository } from '../repositories/documents.repository'
import { RetrievalRepository } from '../repositories/retrieval.repository'
import { buildKeywordQuery } from '../utils/tsquery.util'
import { TextSearchConfig } from '../utils/text-language'
import { createTestDatabase } from './pglite.helper'

const OWNER = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'

let db: PGlite
let documents: DocumentsRepository
let retrieval: RetrievalRepository

const addDocument = async (title: string, content: string, config: TextSearchConfig) => {
  const created = await documents.create({
    title,
    sourceType: DocumentSourceType.File,
    sourceRef: `${title}.md`,
    ownerId: OWNER,
  })
  if (!created) throw new Error('not created')
  await documents.insertChunks(
    created.id,
    [{ content, page: null, position: 0 }],
    [[1, 0, 0]],
    config,
  )
  await documents.updateStatus(created.id, DocumentStatus.Ready)
}

const find = async (question: string): Promise<string[]> =>
  (await retrieval.searchKeyword(buildKeywordQuery(question), 10, OWNER)).map(
    (hit) => hit.documentTitle,
  )

beforeAll(async () => {
  const database = await createTestDatabase()
  db = database.db
  documents = new DocumentsRepository(database.pg)
  retrieval = new RetrievalRepository(database.pg)
  await addDocument(
    'english',
    'The invoices are paid within thirty days.',
    TextSearchConfig.English,
  )
  await addDocument(
    'german',
    'Die Rechnungen werden innerhalb von dreißig Tagen bezahlt.',
    TextSearchConfig.German,
  )
  await addDocument(
    'czech',
    'Faktura je splatná do třiceti dnů od vystavení.',
    TextSearchConfig.Simple,
  )
  await addDocument(
    'ukrainian',
    'Рахунок потрібно оплатити протягом тридцяти днів.',
    TextSearchConfig.Simple,
  )
})

afterAll(async () => {
  await db.close()
})

describe('keyword search in every language', () => {
  it('stems English words', async () => {
    expect(await find('How are invoice payments handled?')).toContain('english')
  })

  it('stems German words with the German dictionary', async () => {
    expect(await find('Wann wird eine Rechnung bezahlt?')).toContain('german')
  })

  it('matches Czech word forms by prefix', async () => {
    expect(await find('Kdy je splatnost faktury?')).toContain('czech')
  })

  it('matches Ukrainian word forms by prefix', async () => {
    expect(await find('Протягом скількох днів оплатити рахунки?')).toContain('ukrainian')
  })

  it('does not match unrelated words', async () => {
    expect(await find('quantum entanglement')).toEqual([])
  })
})
