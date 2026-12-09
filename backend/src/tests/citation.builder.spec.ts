import { resolveCitations, buildCitations, isSupported } from '../utils/citation.builder'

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
    expect(
      buildCitations('Support answers within one day [2] and again [2].', candidates),
    ).toHaveLength(1)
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

describe('citation support check', () => {
  const candidates = [
    chunk(1, 'Backups run every night and are kept for 30 days in the cloud.'),
    chunk(2, 'Support answers within one business day, Monday to Friday.'),
  ]

  it('accepts a sentence its passage supports, also in another word form', () => {
    expect(
      isSupported(
        'Backups are kept for thirty days in the cloud [1].',
        candidates[0]?.content ?? '',
      ),
    ).toBe(true)
    expect(isSupported('The backup runs nightly [1].', candidates[0]?.content ?? '')).toBe(true)
  })

  it('rejects a sentence whose passage says something else', () => {
    expect(
      isSupported('Refunds are paid within fourteen days [2].', candidates[1]?.content ?? ''),
    ).toBe(false)
  })

  it('drops a citation that points at the wrong passage and keeps the right one', () => {
    const citations = buildCitations(
      'Backups are kept for 30 days [1]. Refunds are paid within fourteen days [2].',
      candidates,
    )
    expect(citations.map((citation) => citation.index)).toEqual([1])
  })

  it('refuses an answer where every citation is unsupported', () => {
    expect(resolveCitations('Refunds are paid within fourteen days [2].', candidates)).toEqual([])
  })

  it('judges nothing when a sentence has no content words', () => {
    expect(isSupported('Yes [1].', candidates[0]?.content ?? '')).toBe(true)
  })

  it('always quotes text that exists verbatim in the passage', () => {
    for (const citation of buildCitations(
      'Support answers within one business day [2].',
      candidates,
    ))
      expect(candidates[1]?.content).toContain(citation.quote)
  })
})

describe('figures and identifiers in a claim', () => {
  const passage = 'The limit is MAX_DOCUMENTS and the price is 120 000 Kč. Backups last 30 days.'

  it('accepts figures that the passage contains, however they are grouped', () => {
    expect(isSupported('The price is 120000 Kč [1].', passage)).toBe(true)
    expect(isSupported('Backups last 30 days [1].', passage)).toBe(true)
  })

  it('rejects a number the passage does not contain', () => {
    expect(isSupported('Backups last 90 days [1].', passage)).toBe(false)
    expect(isSupported('The price is 150 000 Kč [1].', passage)).toBe(false)
  })

  it('rejects an identifier the passage does not contain', () => {
    expect(isSupported('The limit is MAX_UPLOADS [1].', passage)).toBe(false)
    expect(isSupported('The limit is MAX_DOCUMENTS [1].', passage)).toBe(true)
  })
})

describe('sources attached without markers', () => {
  const passages = [
    chunk(1, 'Backups run every night and are kept for 30 days in the cloud.'),
    chunk(2, 'Support answers within one business day, Monday to Friday.'),
  ]

  it('attaches a passage only when one answer sentence is supported by it', () => {
    const citations = resolveCitations(
      'Backups run every night and are kept in the cloud. Weather is nice.',
      passages,
    )
    expect(citations.map((citation) => citation.index)).toEqual([1])
  })

  it('attaches nothing when the answer contradicts the figures', () => {
    expect(
      resolveCitations('Backups run every night and are kept for 90 days in the cloud.', passages),
    ).toEqual([])
  })
})
