import { parseSseBuffer } from '@utils/sse-parser'

const frame = (data: unknown) => `data: ${JSON.stringify(data)}\n\n`

describe('parseSseBuffer', () => {
  it('parses complete events and keeps the unfinished tail', () => {
    const buffer = `${frame({ type: 'meta', queryId: 'q1' })}${frame({ type: 'token', text: 'Hi' })}data: {"type":"tok`
    expect(parseSseBuffer(buffer)).toEqual({
      events: [
        { type: 'meta', queryId: 'q1' },
        { type: 'token', text: 'Hi' },
      ],
      rest: 'data: {"type":"tok',
    })
  })

  it('completes an event once the rest of it arrives', () => {
    const first = parseSseBuffer('data: {"type":"token","text":"a"}\n')
    expect(first.events).toEqual([])
    const second = parseSseBuffer(`${first.rest}\n`)
    expect(second.events).toEqual([{ type: 'token', text: 'a' }])
    expect(second.rest).toBe('')
  })

  it('skips frames that are not data, not JSON or not a known event', () => {
    const buffer = `: heartbeat\n\n${'data: nope\n\n'}${frame({ type: 'unknown' })}${frame({ type: 'token', text: 'ok' })}`
    expect(parseSseBuffer(buffer).events).toEqual([{ type: 'token', text: 'ok' }])
  })

  it('returns nothing for an empty buffer', () => {
    expect(parseSseBuffer('')).toEqual({ events: [], rest: '' })
  })
})
