import { fuseRankings } from '../utils/rrf'

import { chunk } from './candidate.fixture'

describe('fuseRankings', () => {
  it('ranks a chunk found by both lists above one found by a single list', () => {
    const shared = chunk(1, 'shared')
    const vectorOnly = chunk(2, 'vector only')
    const keywordOnly = chunk(3, 'keyword only')
    const fused = fuseRankings(
      [
        [vectorOnly, shared],
        [shared, keywordOnly],
      ],
      10,
    )
    expect(fused[0]?.chunkId).toBe('chunk-1')
    expect(fused).toHaveLength(3)
  })

  it('keeps scores from the list that had them and sums the fused score', () => {
    const vector = { ...chunk(1, 'a'), vectorScore: 0.9, keywordScore: null }
    const keyword = { ...chunk(1, 'a'), vectorScore: null, keywordScore: 0.4 }
    const [merged] = fuseRankings([[vector], [keyword]], 5)
    expect(merged?.vectorScore).toBe(0.9)
    expect(merged?.keywordScore).toBe(0.4)
    expect(merged?.fusedScore).toBeCloseTo(2 / 61)
  })

  it('respects the limit and handles empty input', () => {
    const list = [chunk(1, 'a'), chunk(2, 'b'), chunk(3, 'c')]
    expect(fuseRankings([list], 2)).toHaveLength(2)
    expect(fuseRankings([], 5)).toEqual([])
  })
})
