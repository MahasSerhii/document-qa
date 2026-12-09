import { NOT_FOUND_SENTINEL } from '../utils/prompt.builder'
import { SentinelGate } from '../utils/sentinel-gate'

describe('SentinelGate', () => {
  const run = (pieces: string[]) => {
    const gate = new SentinelGate(NOT_FOUND_SENTINEL)
    const shown = pieces.map((piece) => gate.push(piece)).join('')
    const tail = gate.finish()
    return { shown: shown + tail.remaining, refused: tail.isSentinel }
  }

  it('never shows the sentinel, even when split across pieces', () => {
    expect(run(['NOT_', 'FOUND'])).toEqual({ shown: '', refused: true })
  })

  it('streams a normal answer unchanged', () => {
    expect(run(['The ', 'answer [1]'])).toEqual({ shown: 'The answer [1]', refused: false })
  })

  it('releases text that only starts like the sentinel', () => {
    expect(run(['NOT ', 'sure'])).toEqual({ shown: 'NOT sure', refused: false })
  })
})
