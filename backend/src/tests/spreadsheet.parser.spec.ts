import * as XLSX from '@e965/xlsx'

import { detectMimeType } from '../utils/file-type.util'

import { parseSpreadsheet } from '../utils/spreadsheet.parser'

const workbookBuffer = (bookType: XLSX.BookType): Buffer => {
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      ['Product', 'Price'],
      ['Widget', 12],
      ['Gadget', 30],
    ]),
    'Prices',
  )
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([]), 'Empty')
  return XLSX.write(workbook, { type: 'buffer', bookType })
}

describe('parseSpreadsheet', () => {
  it.each(['biff8', 'xlsx'] as const)('keeps headers next to values (%s)', (bookType) => {
    const pages = parseSpreadsheet(workbookBuffer(bookType))
    expect(pages).toHaveLength(1)
    expect(pages[0]?.text).toBe(
      'Sheet: Prices\nProduct: Widget | Price: 12\nProduct: Gadget | Price: 30',
    )
  })

  it('accepts .xls and .xlsx by content and extension', () => {
    expect(detectMimeType('a.xls', workbookBuffer('biff8'))).toContain('ms-excel')
    expect(detectMimeType('a.xlsx', workbookBuffer('xlsx'))).toContain('spreadsheetml')
  })

  it('rejects an .xls that is really text', () => {
    expect(() => detectMimeType('a.xls', Buffer.from('plain'))).toThrow()
  })
})
