import { decodeBody } from '../utils/charset.util'

const WINDOWS_1250_ZLUTOUCKY = Buffer.from([0x9e, 0x6c, 0x75, 0x9d, 0x6f, 0x75, 0xe8, 0x6b, 0xfd])

describe('decodeBody', () => {
  it('reads the charset from the Content-Type header', () => {
    expect(decodeBody(WINDOWS_1250_ZLUTOUCKY, 'text/html; charset=windows-1250')).toBe('žluťoučký')
  })

  it('falls back to the meta tag when the header has no charset', () => {
    const page = Buffer.concat([
      Buffer.from('<html><head><meta charset="windows-1250"></head><body>'),
      WINDOWS_1250_ZLUTOUCKY,
    ])
    expect(decodeBody(page, 'text/html')).toContain('žluťoučký')
  })

  it('defaults to UTF-8 and survives an unknown charset name', () => {
    expect(decodeBody(Buffer.from('žluťoučký', 'utf8'), 'text/html')).toBe('žluťoučký')
    expect(decodeBody(Buffer.from('plain'), 'text/html; charset=nonsense-1')).toBe('plain')
  })
})
