import { RetrievalMode } from '../constants/api.enums'
import { DEFAULT_DOCUMENT_TEXT } from '../constants/default-document.content'
import { chunkPages } from '../utils/chunker'
import { isSupported } from '../utils/citation.builder'
import { buildEvalIndex } from './eval/eval-index'
import type { EvalIndex } from './eval/eval-index'
import { EVAL_CORPUS } from './eval/corpus'
import { GOLDEN_QUESTIONS } from './eval/golden-questions'
import type { GoldenQuestion } from './eval/golden-questions'
import { MULTILINGUAL_QUESTIONS } from './eval/multilingual-questions'
import { falseRefusalRate, recall, refusalAccuracy } from './eval/retrieval-metrics'
import type { Judged } from './eval/retrieval-metrics'

const MIN_VECTOR_SCORE = 0.45
const QUESTIONS: GoldenQuestion[] = [...GOLDEN_QUESTIONS, ...MULTILINGUAL_QUESTIONS]

interface Floors {
  recall: number
  refusal?: number
  falseRefusal?: number
}

const FLOORS: Record<RetrievalMode, Floors> = {
  [RetrievalMode.Keyword]: { recall: 0.8, refusal: 0.9, falseRefusal: 0.05 },
  [RetrievalMode.Vector]: { recall: 0.8 },
  [RetrievalMode.Hybrid]: { recall: 0.9, refusal: 0.9, falseRefusal: 0.05 },
}

const MODES = [RetrievalMode.Keyword, RetrievalMode.Vector, RetrievalMode.Hybrid]

let index: EvalIndex
const judgedByMode = new Map<RetrievalMode, Judged[]>()

const judge = async (mode: RetrievalMode): Promise<Judged[]> => {
  const results: Judged[] = []
  for (const golden of QUESTIONS) {
    const found = await index.search(golden.question, mode, MIN_VECTOR_SCORE)
    const evidence = golden.evidence?.toLowerCase() ?? null
    results.push({
      answerable: evidence !== null,
      foundEvidence:
        evidence !== null &&
        found.candidates.some((candidate) => candidate.content.toLowerCase().includes(evidence)),
      refused: !found.relevant,
    })
  }
  return results
}

beforeAll(async () => {
  index = await buildEvalIndex()
  for (const mode of MODES) judgedByMode.set(mode, await judge(mode))
}, 120_000)

afterAll(async () => {
  await index.db.close()
})

describe('retrieval evaluation across five documents in four languages', () => {
  it('has answerable and unanswerable questions in every language', () => {
    const texts = QUESTIONS.map((golden) => golden.question).join(' ')
    expect(/[а-яіїє]/i.test(texts)).toBe(true)
    expect(/[ěščřž]/i.test(texts)).toBe(true)
    expect(/[äöüß]/i.test(texts)).toBe(true)
    expect(QUESTIONS.some((golden) => golden.evidence === null)).toBe(true)
  })

  it.each(MODES)('%s mode stays above its quality floors', (mode) => {
    const judged = judgedByMode.get(mode) ?? []
    const floors = FLOORS[mode]
    expect(recall(judged)).toBeGreaterThanOrEqual(floors.recall)
    expect(refusalAccuracy(judged)).toBeGreaterThanOrEqual(floors.refusal ?? 0)
    expect(falseRefusalRate(judged)).toBeLessThanOrEqual(floors.falseRefusal ?? 1)
  })

  it('hybrid finds at least as much evidence as either single mode', () => {
    const [keyword, vector, hybrid] = MODES.map((mode) => recall(judgedByMode.get(mode) ?? []))
    expect(hybrid).toBeGreaterThanOrEqual(Math.max(keyword ?? 0, vector ?? 0))
  })

  it('finds the Czech and Ukrainian evidence by keywords alone', async () => {
    const local = MULTILINGUAL_QUESTIONS.filter((golden) => /[ěščřžа-яіїє]/i.test(golden.question))
    const judged: Judged[] = []
    for (const golden of local) {
      const found = await index.search(golden.question, RetrievalMode.Keyword, MIN_VECTOR_SCORE)
      const evidence = golden.evidence?.toLowerCase()
      judged.push({
        answerable: evidence !== undefined,
        foundEvidence: found.candidates.some((candidate) =>
          candidate.content.toLowerCase().includes(evidence ?? '\u0000'),
        ),
        refused: !found.relevant,
      })
    }
    expect(recall(judged)).toBe(1)
    expect(refusalAccuracy(judged)).toBe(1)
  })
})

describe('faithfulness of the evidence', () => {
  it('every evidence phrase is supported by the passage that contains it', () => {
    const texts = [DEFAULT_DOCUMENT_TEXT, ...EVAL_CORPUS.map((document) => document.text)]
    const chunks = texts.flatMap((text) =>
      chunkPages([{ page: 1, text }], { size: 900, overlap: 150 }),
    )
    for (const golden of QUESTIONS) {
      if (!golden.evidence) continue
      const evidence = golden.evidence.toLowerCase()
      const passage = chunks.find((chunk) => chunk.content.toLowerCase().includes(evidence))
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
