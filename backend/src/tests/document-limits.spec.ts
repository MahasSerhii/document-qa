import * as XLSX from '@e965/xlsx'

import { IngestionFailedException } from '../exceptions'
import { assertArchiveWithinLimits, assertTextWithinLimits } from '../utils/document-limits'

const CENTRAL_SIGNATURE = 0x02014b50
const EOCD_SIGNATURE = 0x06054b50
const HEADER_SIZE = 46
const MEGABYTE = 1024 * 1024

const archive = (sizes: number[]): Buffer => {
  const headers = sizes.map((size, index) => {
    const name = Buffer.from(`part${index}.xml`)
    const header = Buffer.alloc(HEADER_SIZE)
    header.writeUInt32LE(CENTRAL_SIGNATURE, 0)
    header.writeUInt32LE(size, 24)
    header.writeUInt16LE(name.length, 28)
    return Buffer.concat([header, name])
  })
  const directory = Buffer.concat(headers)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(EOCD_SIGNATURE, 0)
  end.writeUInt16LE(sizes.length, 10)
  end.writeUInt32LE(directory.length, 12)
  end.writeUInt32LE(2, 16)
  return Buffer.concat([Buffer.from('PK'), Buffer.alloc(0), directory, end])
}

describe('assertArchiveWithinLimits', () => {
  it('accepts an archive whose parts unpack to less than the limit', () => {
    expect(() =>
      assertArchiveWithinLimits(archive([MEGABYTE, MEGABYTE]), 5 * MEGABYTE),
    ).not.toThrow()
  })

  it('accepts a real workbook and refuses it when the limit is tiny', () => {
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([
        ['a', 'b'],
        [1, 2],
      ]),
      'S',
    )
    const file = Buffer.from(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }))
    expect(() => assertArchiveWithinLimits(file, MEGABYTE)).not.toThrow()
    expect(() => assertArchiveWithinLimits(file, 10)).toThrow(/when unpacked/)
  })

  it('refuses a zip bomb by its unpacked size', () => {
    expect(() =>
      assertArchiveWithinLimits(archive([4 * MEGABYTE, 4 * MEGABYTE]), 5 * MEGABYTE),
    ).toThrow(/larger than 5 MB when unpacked/)
  })

  it('refuses parts that need the zip64 format', () => {
    expect(() => assertArchiveWithinLimits(archive([0xffffffff]), 5 * MEGABYTE)).toThrow(
      IngestionFailedException,
    )
  })

  it('refuses a broken archive and leaves files that are not archives alone', () => {
    expect(() => assertArchiveWithinLimits(Buffer.from('PK nothing useful'), MEGABYTE)).toThrow(
      /not a valid Office document/,
    )
    expect(() => assertArchiveWithinLimits(Buffer.from('%PDF-1.4'), MEGABYTE)).not.toThrow()
  })
})

describe('assertTextWithinLimits', () => {
  const limits = { maxUnzippedBytes: MEGABYTE, maxExtractedChars: 100, maxPages: 2 }

  it('accepts text inside the limits', () => {
    expect(() => assertTextWithinLimits([{ page: 1, text: 'a'.repeat(50) }], limits)).not.toThrow()
  })

  it('refuses too many pages and too much text', () => {
    const pages = [1, 2, 3].map((page) => ({ page, text: 'a' }))
    expect(() => assertTextWithinLimits(pages, limits)).toThrow(/more than 2 pages/)
    expect(() => assertTextWithinLimits([{ page: null, text: 'a'.repeat(101) }], limits)).toThrow(
      /too much text/,
    )
  })
})
