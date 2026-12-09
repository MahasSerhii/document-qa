import { SupportedMimeType } from '../constants/enums.constants'

vi.mock('pdf-parse', () => ({ default: vi.fn() }))
vi.mock('mammoth', () => ({ default: { extractRawText: vi.fn() } }))

import { PARSERS } from '../utils/document-parsers'

describe('PARSERS', () => {
  it('has a parser for every supported file type', () => {
    for (const mime of Object.values(SupportedMimeType))
      expect(PARSERS[mime].parse).toBeTypeOf('function')
  })

  it.each([SupportedMimeType.Text, SupportedMimeType.Markdown])(
    'reads %s as one page of utf-8 text',
    async (mime) => {
      const pages = await PARSERS[mime].parse(Buffer.from('Příliš žluťoučký kůň', 'utf8'))
      expect(pages).toEqual([{ page: null, text: 'Příliš žluťoučký kůň' }])
    },
  )

  it.each([SupportedMimeType.Png, SupportedMimeType.Jpeg, SupportedMimeType.Webp])(
    'asks for the parser service when %s is read without it',
    async (mime) => {
      await expect(PARSERS[mime].parse(Buffer.from(''))).rejects.toThrow('PARSER_URL')
    },
  )

  it('shares one parser between xls and xlsx', () => {
    expect(PARSERS[SupportedMimeType.Xls]).toBe(PARSERS[SupportedMimeType.Xlsx])
  })
})
