import type { Citation } from '@generated/openapi'

import { segmentAnswer } from '@utils/answer-text'

const cite = (index: number) => ({ index }) as Citation

describe('segmentAnswer', () => {
  it('splits text and known citation markers in order', () => {
    expect(segmentAnswer('Pay in 30 days [1]. Late fees apply [2].', [cite(1), cite(2)])).toEqual([
      { kind: 'text', text: 'Pay in 30 days ' },
      { kind: 'citation', index: 1 },
      { kind: 'text', text: '. Late fees apply ' },
      { kind: 'citation', index: 2 },
      { kind: 'text', text: '.' },
    ])
  })

  it('keeps a marker without a matching citation as plain text', () => {
    expect(segmentAnswer('Unknown [3]', [cite(1)])).toEqual([
      { kind: 'text', text: 'Unknown ' },
      { kind: 'text', text: '[3]' },
    ])
  })

  it('returns one text part when there are no markers, and nothing for an empty answer', () => {
    expect(segmentAnswer('Plain answer', [])).toEqual([{ kind: 'text', text: 'Plain answer' }])
    expect(segmentAnswer('', [cite(1)])).toEqual([])
  })
})
