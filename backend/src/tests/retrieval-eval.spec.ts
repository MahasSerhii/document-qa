import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { PGlite } from '@electric-sql/pglite'

import { DocumentSourceType, DocumentStatus } from '../constants/api.enums'
import { DEFAULT_DOCUMENT_TEXT } from '../constants/default-document.content'
import { DocumentsRepository } from '../repositories/documents.repository'
import { RetrievalRepository } from '../repositories/retrieval.repository'
import { chunkPages } from '../utils/chunker'
import { detectTextSearchConfig } from '../utils/text-language'
import { buildKeywordQuery } from '../utils/tsquery.util'
import { isSupported } from '../utils/citation.builder'
import { GOLDEN_QUESTIONS } from './eval/golden-questions'
import { falseRefusalRate, recall, refusalAccuracy } from './eval/retrieval-metrics'
import type { Judged } from './eval/retrieval-metrics'
import { createTestDatabase } from './pglite.helper'

const OWNER = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
const TOP_K = 6
const MIN_KEYWORD_SCORE = Number(
  /^MIN_KEYWORD_SCORE=(\S+)/m.exec(
    readFileSync(join(__dirname, '..', '..', '..', '.env.example'), 'utf8'),
  )?.[1],
)
const MIN_RECALL = 0.75
const MIN_REFUSAL_ACCURACY = 0.9
const MAX_FALSE_REFUSALS = 0.05

let db: PGlite
let retrieval: RetrievalRepository
let judged: Judged[] = []

beforeAll(async () => {
  const database = await createTestDatabase()
  db = database.db
  const documents = new DocumentsRepository(database.pg)
  retrieval = new RetrievalRepository(database.pg)
  const created = await documents.create({
    title: 'About this demo',
    sourceType: DocumentSourceType.File,
    sourceRef: 'about.md',
    ownerId: OWNER,
  })
  if (!created) throw new Error('not created')
  const chunks = chunkPages([{ page: 1, text: DEFAULT_DOCUMENT_TEXT }], { size: 900, overlap: 150 })
  await documents.insertChunks(
    created.id,
    chunks,
    chunks.map(() => [1, 0, 0]),
    detectTextSearchConfig(DEFAULT_DOCUMENT_TEXT),
  )
  await documents.updateStatus(created.id, DocumentStatus.Ready)

  judged = []
  for (const golden of GOLDEN_QUESTIONS) {
    const hits = await retrieval.searchKeyword(buildKeywordQuery(golden.question), TOP_K, OWNER)
    judged.push({
      answerable: golden.evidence !== null,
      foundEvidence:
        golden.evidence !== null &&
        hits.some((hit) =>
          hit.content.toLowerCase().includes(golden.evidence?.toLowerCase() ?? ''),
        ),
      refused: !hits.some((hit) => (hit.keywordScore ?? 0) >= MIN_KEYWORD_SCORE),
    })
  }
})

afterAll(async () => {
  await db.close()
})

describe('retrieval evaluation on the golden questions', () => {
  it('has both answerable and unanswerable questions', () => {
    expect(judged.some((item) => item.answerable)).toBe(true)
    expect(judged.some((item) => !item.answerable)).toBe(true)
  })

  it(`finds the evidence passage for at least ${MIN_RECALL * 100}% of answerable questions`, () => {
    expect(recall(judged)).toBeGreaterThanOrEqual(MIN_RECALL)
  })

  it(`refuses at least ${MIN_REFUSAL_ACCURACY * 100}% of unanswerable questions`, () => {
    expect(refusalAccuracy(judged)).toBeGreaterThanOrEqual(MIN_REFUSAL_ACCURACY)
  })

  it('does not refuse answerable questions too often', () => {
    expect(falseRefusalRate(judged)).toBeLessThanOrEqual(MAX_FALSE_REFUSALS)
  })

  it('reports the metrics as numbers between 0 and 1', () => {
    for (const value of [recall(judged), refusalAccuracy(judged), falseRefusalRate(judged)]) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })
})

describe('faithfulness of the evidence', () => {
  it('every evidence phrase is supported by the passage that contains it', () => {
    const chunks = chunkPages([{ page: 1, text: DEFAULT_DOCUMENT_TEXT }], {
      size: 900,
      overlap: 150,
    })
    for (const golden of GOLDEN_QUESTIONS) {
      if (!golden.evidence) continue
      const passage = chunks.find((chunk) =>
        chunk.content.toLowerCase().includes(golden.evidence?.toLowerCase() ?? ''),
      )
      expect(passage, golden.question).toBeDefined()
      expect(isSupported(golden.evidence, passage?.content ?? '')).toBe(true)
    }
  })
})

describe('retrieval metrics', () => {
  const sample: Judged[] = [
    { answerable: true, foundEvidence: true, refused: false },
    { answerable: true, foundEvidence: false, refused: true },
    { answerable: false, foundEvidence: false, refused: true },
    { answerable: false, foundEvidence: false, refused: false },
  ]

  it('computes recall, refusal accuracy and false refusals', () => {
    expect(recall(sample)).toBe(0.5)
    expect(refusalAccuracy(sample)).toBe(0.5)
    expect(falseRefusalRate(sample)).toBe(0.5)
  })

  it('treats an empty group as perfect', () => {
    expect(recall([])).toBe(1)
    expect(refusalAccuracy([])).toBe(1)
  })
})
