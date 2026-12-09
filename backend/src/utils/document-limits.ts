import { IngestionFailedException } from '../exceptions'
import type { ParsedPage } from '../models/documents.models'

const ZIP_MAGIC = 'PK'
const EOCD_SIGNATURE = 0x06054b50
const CENTRAL_SIGNATURE = 0x02014b50
const EOCD_MIN_SIZE = 22
const EOCD_MAX_COMMENT = 65535
const EOCD_ENTRIES = 10
const EOCD_DIRECTORY_OFFSET = 16
const CENTRAL_HEADER_SIZE = 46
const CENTRAL_UNCOMPRESSED_SIZE = 24
const CENTRAL_NAME_LENGTH = 28
const CENTRAL_EXTRA_LENGTH = 30
const CENTRAL_COMMENT_LENGTH = 32
const ZIP64_MARKER = 0xffffffff
const BYTES_PER_MEGABYTE = 1024 * 1024
const MAX_ARCHIVE_ENTRIES = 5000

export interface DocumentLimits {
  maxUnzippedBytes: number
  maxExtractedChars: number
  maxPages: number
}

const findEndOfDirectory = (buffer: Buffer): number => {
  const lowest = Math.max(0, buffer.length - EOCD_MIN_SIZE - EOCD_MAX_COMMENT)
  for (let at = buffer.length - EOCD_MIN_SIZE; at >= lowest; at -= 1) {
    if (buffer.readUInt32LE(at) === EOCD_SIGNATURE) return at
  }
  return -1
}

export const assertArchiveWithinLimits = (buffer: Buffer, maxUnzippedBytes: number): void => {
  if (buffer.subarray(0, ZIP_MAGIC.length).toString('latin1') !== ZIP_MAGIC) return
  const end = findEndOfDirectory(buffer)
  if (end < 0) throw new IngestionFailedException('The file is not a valid Office document')
  const entries = buffer.readUInt16LE(end + EOCD_ENTRIES)
  if (entries > MAX_ARCHIVE_ENTRIES)
    throw new IngestionFailedException('The file contains too many parts')
  let at = buffer.readUInt32LE(end + EOCD_DIRECTORY_OFFSET)
  let total = 0
  for (let index = 0; index < entries; index += 1) {
    if (at + CENTRAL_HEADER_SIZE > buffer.length || buffer.readUInt32LE(at) !== CENTRAL_SIGNATURE)
      throw new IngestionFailedException('The file is not a valid Office document')
    const size = buffer.readUInt32LE(at + CENTRAL_UNCOMPRESSED_SIZE)
    total += size === ZIP64_MARKER ? maxUnzippedBytes + 1 : size
    if (total > maxUnzippedBytes)
      throw new IngestionFailedException(
        `The file is larger than ${Math.round(maxUnzippedBytes / BYTES_PER_MEGABYTE)} MB when unpacked`,
      )
    at +=
      CENTRAL_HEADER_SIZE +
      buffer.readUInt16LE(at + CENTRAL_NAME_LENGTH) +
      buffer.readUInt16LE(at + CENTRAL_EXTRA_LENGTH) +
      buffer.readUInt16LE(at + CENTRAL_COMMENT_LENGTH)
  }
}

export const assertTextWithinLimits = (pages: ParsedPage[], limits: DocumentLimits): void => {
  const numbered = pages.filter((page) => page.page !== null).length
  if (numbered > limits.maxPages)
    throw new IngestionFailedException(`The document has more than ${limits.maxPages} pages`)
  const characters = pages.reduce((sum, page) => sum + page.text.length, 0)
  if (characters > limits.maxExtractedChars)
    throw new IngestionFailedException(
      `The document has too much text (more than ${limits.maxExtractedChars} characters)`,
    )
}
