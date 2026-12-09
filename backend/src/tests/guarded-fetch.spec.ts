import { guardedFetch } from '../utils/guarded-fetch'
import { UrlBlockedException } from '../exceptions'

describe('guardedFetch', () => {
  it.each(['http://127.0.0.1/v1', 'https://localhost/v1'])('refuses %s', async (url) => {
    await expect(guardedFetch(url)).rejects.toSatisfy(
      (error: Error) =>
        error instanceof UrlBlockedException || error.cause instanceof UrlBlockedException,
    )
  })

  it('refuses unusual ports and credentials', async () => {
    await expect(guardedFetch('https://example.com:8443/v1')).rejects.toBeInstanceOf(
      UrlBlockedException,
    )
    await expect(guardedFetch('https://user:pw@example.com/v1')).rejects.toBeInstanceOf(
      UrlBlockedException,
    )
  })
})
