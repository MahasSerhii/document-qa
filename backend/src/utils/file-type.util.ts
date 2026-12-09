import { extname } from 'node:path'

import { SupportedMimeType } from '../constants/enums.constants'

import { UnsupportedFileTypeException } from '../exceptions'

const EXTENSIONS = new Map<string, SupportedMimeType>([
  ['.pdf', SupportedMimeType.Pdf],
  ['.png', SupportedMimeType.Png],
  ['.jpg', SupportedMimeType.Jpeg],
  ['.jpeg', SupportedMimeType.Jpeg],
  ['.webp', SupportedMimeType.Webp],
  ['.docx', SupportedMimeType.Docx],
  ['.xls', SupportedMimeType.Xls],
  ['.xlsx', SupportedMimeType.Xlsx],
  ['.md', SupportedMimeType.Markdown],
  ['.markdown', SupportedMimeType.Markdown],
  ['.txt', SupportedMimeType.Text],
])

const PDF_MAGIC = '%PDF-'
const ZIP_MAGIC = 'PK\u0003\u0004'
const PNG_MAGIC = '\u0089PNG'
const JPEG_MAGIC = '\u00ff\u00d8\u00ff'
const RIFF_MAGIC = 'RIFF'
const WEBP_MAGIC = 'WEBP'
const WEBP_OFFSET = 8
const OLE_MAGIC = '\u00d0\u00cf\u0011\u00e0\u00a1\u00b1\u001a\u00e1'
const TEXT_SNIFF_BYTES = 8000

const startsWith = (buffer: Buffer, magic: string): boolean =>
  buffer.subarray(0, magic.length).toString('latin1') === magic

const matchesContent = (mime: SupportedMimeType, buffer: Buffer): boolean => {
  switch (mime) {
    case SupportedMimeType.Pdf:
      return startsWith(buffer, PDF_MAGIC)
    case SupportedMimeType.Png:
      return startsWith(buffer, PNG_MAGIC)
    case SupportedMimeType.Jpeg:
      return startsWith(buffer, JPEG_MAGIC)
    case SupportedMimeType.Webp:
      return (
        startsWith(buffer, RIFF_MAGIC) &&
        buffer.subarray(WEBP_OFFSET, WEBP_OFFSET + WEBP_MAGIC.length).toString('latin1') ===
          WEBP_MAGIC
      )
    case SupportedMimeType.Docx:
    case SupportedMimeType.Xlsx:
      return startsWith(buffer, ZIP_MAGIC)
    case SupportedMimeType.Xls:
      return startsWith(buffer, OLE_MAGIC)
    default:
      return !buffer.subarray(0, TEXT_SNIFF_BYTES).includes(0)
  }
}

export const detectMimeType = (filename: string, buffer: Buffer): SupportedMimeType => {
  const mime = EXTENSIONS.get(extname(filename).toLowerCase())
  if (!mime || !matchesContent(mime, buffer)) throw new UnsupportedFileTypeException(filename)
  return mime
}

export const titleFromFilename = (filename: string): string =>
  filename.replace(extname(filename), '').trim() || filename
