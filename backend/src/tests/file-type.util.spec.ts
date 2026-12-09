import { SupportedMimeType } from '../constants/enums.constants'

import { UnsupportedFileTypeException } from '../exceptions'
import { detectMimeType, titleFromFilename } from '../utils/file-type.util'

const bytes = (text: string): Buffer => Buffer.from(text, 'latin1')

describe('detectMimeType', () => {
  it('accepts files whose content matches the extension', () => {
    expect(detectMimeType('a.pdf', bytes('%PDF-1.7'))).toBe(SupportedMimeType.Pdf)
    expect(detectMimeType('a.DOCX', bytes('PK\u0003\u0004rest'))).toBe(SupportedMimeType.Docx)
    expect(detectMimeType('a.xlsx', bytes('PK\u0003\u0004rest'))).toBe(SupportedMimeType.Xlsx)
    expect(detectMimeType('a.png', bytes('\u0089PNG\r\n'))).toBe(SupportedMimeType.Png)
    expect(detectMimeType('a.JPG', bytes('\u00ff\u00d8\u00ffjfif'))).toBe(SupportedMimeType.Jpeg)
    expect(detectMimeType('a.webp', bytes('RIFF1234WEBPVP8 '))).toBe(SupportedMimeType.Webp)
    expect(detectMimeType('notes.md', bytes('# Title'))).toBe(SupportedMimeType.Markdown)
    expect(detectMimeType('notes.txt', bytes('plain'))).toBe(SupportedMimeType.Text)
  })

  it('rejects a wrong extension, a mismatching signature and binary text', () => {
    expect(() => detectMimeType('a.exe', bytes('MZ'))).toThrow(UnsupportedFileTypeException)
    expect(() => detectMimeType('a.webp', bytes('RIFF1234WAVE'))).toThrow(
      UnsupportedFileTypeException,
    )
    expect(() => detectMimeType('a.png', bytes('GIF89a'))).toThrow(UnsupportedFileTypeException)
    expect(() => detectMimeType('a.pdf', bytes('not a pdf'))).toThrow(UnsupportedFileTypeException)
    expect(() => detectMimeType('a.txt', Buffer.from([65, 0, 66]))).toThrow(
      UnsupportedFileTypeException,
    )
  })
})

describe('titleFromFilename', () => {
  it('removes the extension and trims', () => {
    expect(titleFromFilename('Annual report.pdf')).toBe('Annual report')
  })

  it('keeps the name when nothing is left', () => {
    expect(titleFromFilename('.md')).toBe('.md')
  })
})
