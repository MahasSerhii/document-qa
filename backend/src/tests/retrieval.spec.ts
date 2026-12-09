import { fuseRankings } from '../utils/rrf'
import type { Candidate } from '../models/retrieval.models'
import { buildTsQuery } from '../utils/tsquery.util'

const candidate = (chunkId: string, overrides: Partial<Candidate> = {}): Candidate => ({
  chunkId,
  documentId: 'doc',
  documentTitle: 'Doc',
  content: chunkId,
  page: null,
  vectorScore: null,
  keywordScore: null,
  fusedScore: 0,
  ...overrides,
})

describe('fuseRankings', () => {
  it('ranks a chunk found by both lists above chunks found by one', () => {
    const vector = [candidate('a', { vectorScore: 0.9 }), candidate('b', { vectorScore: 0.8 })]
    const keyword = [candidate('b', { keywordScore: 0.4 }), candidate('c', { keywordScore: 0.3 })]
    const fused = fuseRankings([vector, keyword], 3)
    expect(fused[0]?.chunkId).toBe('b')
    expect(fused[0]).toMatchObject({ vectorScore: 0.8, keywordScore: 0.4 })
    expect(fused.map((item) => item.chunkId)).toEqual(['b', 'a', 'c'])
  })

  it('respects the limit', () => {
    const list = ['a', 'b', 'c', 'd'].map((id) => candidate(id))
    expect(fuseRankings([list], 2)).toHaveLength(2)
  })
})

describe('buildTsQuery', () => {
  it('builds an OR query from letters and digits only', () => {
    expect(buildTsQuery("What's the retention period for logs?")).toBe(
      'what | the | retention | period | for | logs',
    )
  })

  it('neutralises tsquery operators', () => {
    expect(buildTsQuery("a & b | c ! (drop table); '--")).toBe('drop | table')
  })

  it('returns an empty string when nothing usable remains', () => {
    expect(buildTsQuery('?! a')).toBe('')
  })
})
