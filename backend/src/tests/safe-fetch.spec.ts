import { UrlBlockedException } from '../exceptions'
import { assertPublicUrl, isSuccessStatus } from '../utils/safe-fetch'

describe('assertPublicUrl', () => {
  it('accepts public http and https addresses', () => {
    expect(() => assertPublicUrl(new URL('https://example.com/page'))).not.toThrow()
    expect(() => assertPublicUrl(new URL('http://example.com:80/'))).not.toThrow()
  })

  it.each([
    'ftp://example.com/file',
    'https://example.com:8443/',
    'https://user:pass@example.com/',
    'http://127.0.0.1/',
    'http://10.0.0.5/admin',
    'http://[::1]/',
    'http://169.254.169.254/latest/meta-data',
  ])('blocks %s', (address) => {
    expect(() => assertPublicUrl(new URL(address))).toThrow(UrlBlockedException)
  })
})

describe('isSuccessStatus', () => {
  it('is true only for 2xx', () => {
    expect([199, 200, 204, 299, 300, 404].map(isSuccessStatus)).toEqual([
      false,
      true,
      true,
      true,
      false,
      false,
    ])
  })
})
