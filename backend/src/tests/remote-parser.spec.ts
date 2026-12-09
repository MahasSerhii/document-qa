import { SupportedMimeType } from '../constants/enums.constants'

import { IngestionFailedException } from '../exceptions'
import { REMOTE_EXTENSIONS, parseWithService } from '../utils/remote-parser'

const jsonResponse = (body: object, status = 200): Response =>
  new Response(JSON.stringify(body), { status })

afterEach(() => vi.unstubAllGlobals())

describe('REMOTE_EXTENSIONS', () => {
  it('sends PDFs and images, not Office or text files', () => {
    expect(Object.keys(REMOTE_EXTENSIONS)).toEqual([
      SupportedMimeType.Pdf,
      SupportedMimeType.Png,
      SupportedMimeType.Jpeg,
      SupportedMimeType.Webp,
    ])
  })
})

describe('parseWithService', () => {
  it('posts the file and returns the pages', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ pages: [{ page: 1, text: 'hello' }] }))
    vi.stubGlobal('fetch', fetchMock)
    const pages = await parseWithService('http://parser:8000', 'pdf', Buffer.from('%PDF-'), 1000)
    expect(pages).toEqual([{ page: 1, text: 'hello' }])
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('http://parser:8000/parse')
    expect((init.body as FormData).get('file')).toBeInstanceOf(Blob)
  })

  it('reports an unreachable service and a refused file as ingestion failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')))
    await expect(parseWithService('http://x', 'png', Buffer.from(''), 1000)).rejects.toThrow(
      'not reachable',
    )
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'bad' }, 422)))
    await expect(parseWithService('http://x', 'png', Buffer.from(''), 1000)).rejects.toThrow(
      IngestionFailedException,
    )
  })
})
