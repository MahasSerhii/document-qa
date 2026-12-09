import * as XLSX from '@e965/xlsx'

import { SPREADSHEET_MAX_ROWS } from '../constants/documents.constants'
import type { ParsedPage } from '../models/documents.models'

const CELL_SEPARATOR = ' | '
const HEADER_SEPARATOR = ': '

const READ_OPTIONS: XLSX.ParsingOptions = {
  type: 'buffer',
  sheetRows: SPREADSHEET_MAX_ROWS + 1,
  cellFormula: false,
  cellHTML: false,
  cellStyles: false,
  bookVBA: false,
}

const isFilled = (cell: string): boolean => cell.trim() !== ''

const rowToLine = (headers: string[], row: string[]): string =>
  row
    .map((cell, column) => ({ cell, header: headers[column] ?? '' }))
    .filter(({ cell }) => isFilled(cell))
    .map(({ cell, header }) => (header ? `${header}${HEADER_SEPARATOR}${cell}` : cell))
    .join(CELL_SEPARATOR)

const sheetToText = (name: string, sheet: XLSX.WorkSheet): string => {
  const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '' })
  const [headers = [], ...body] = rows
  const lines = body.map((row) => rowToLine(headers, row)).filter(Boolean)
  return lines.length > 0 ? [`Sheet: ${name}`, ...lines].join('\n') : ''
}

export const parseSpreadsheet = (buffer: Buffer): ParsedPage[] => {
  const workbook = XLSX.read(buffer, READ_OPTIONS)
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name]
    return { page: null, text: sheet ? sheetToText(name, sheet) : '' }
  }).filter((page) => page.text !== '')
}
