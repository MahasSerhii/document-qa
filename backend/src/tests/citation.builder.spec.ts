import { resolveCitations, buildCitations } from '../utils/citation.builder'

import { chunk } from './candidate.fixture'

describe('buildCitations', () => {
  const candidates = [
    chunk(1, 'Backups run every night. Backups are kept for 30 days.'),
    chunk(2, 'Support answers within one business day.'),
  ]

  it('cites only markers that exist and picks a verbatim quote from the chunk', () => {
    const citations = buildCitations(
      'Backups are kept for 30 days [1]. Ghost source [7].',
      candidates,
    )
    expect(citations).toHaveLength(1)
    expect(citations[0]).toMatchObject({ index: 1, chunkId: 'chunk-1', page: 1 })
    expect(candidates[0]?.content).toContain(citations[0]?.quote ?? '')
    expect(citations[0]?.quote).toBe('Backups are kept for 30 days.')
  })

  it('returns no citations when the answer has no markers', () => {
    expect(buildCitations('No markers here.', candidates)).toEqual([])
  })

  it('deduplicates repeated markers', () => {
    expect(buildCitations('A [2] and again [2].', candidates)).toHaveLength(1)
  })
})

describe('resolveCitations', () => {
  const passages = [
    chunk(1, 'eValue builds web applications and mobile apps for clients in Czechia.'),
  ]

  it('uses the [n] markers when the model wrote them', () => {
    expect(resolveCitations('eValue builds web apps [1].', passages)).toHaveLength(1)
  })

  it('still shows the source when the model forgot the markers but used the passage', () => {
    const citations = resolveCitations(
      'eValue builds web applications and mobile apps for clients.',
      passages,
    )
    expect(citations.map((c) => c.index)).toEqual([1])
  })

  it('returns nothing for an answer no passage supports', () => {
    expect(
      resolveCitations('They offer cloud hosting, consulting and training worldwide.', passages),
    ).toEqual([])
  })
})
