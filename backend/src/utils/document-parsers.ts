import mammoth from 'mammoth'
import { SupportedMimeType } from '../constants/enums.constants'

import { IngestionFailedException } from '../exceptions'
import type { ParsedPage } from '../models/documents.models'

import { parseSpreadsheet } from './spreadsheet.parser'

export interface DocumentParser {
  parse(buffer: Buffer): Promise<ParsedPage[]>
}

const docxParser: DocumentParser = {
  async parse(buffer) {
    const result = await mammoth.extractRawText({ buffer })
    return [{ page: null, text: result.value }]
  },
}

const spreadsheetParser: DocumentParser = {
  async parse(buffer) {
    return parseSpreadsheet(buffer)
  },
}

const textParser: DocumentParser = {
  async parse(buffer) {
    return [{ page: null, text: buffer.toString('utf8') }]
  },
}

const parserServiceOnly: DocumentParser = {
  parse() {
    return Promise.reject(
      new IngestionFailedException(
        'PDF files and images are read by the parser service: set PARSER_URL',
      ),
    )
  },
}

export const PARSERS: Record<SupportedMimeType, DocumentParser> = {
  [SupportedMimeType.Pdf]: parserServiceOnly,
  [SupportedMimeType.Png]: parserServiceOnly,
  [SupportedMimeType.Jpeg]: parserServiceOnly,
  [SupportedMimeType.Webp]: parserServiceOnly,
  [SupportedMimeType.Docx]: docxParser,
  [SupportedMimeType.Xls]: spreadsheetParser,
  [SupportedMimeType.Xlsx]: spreadsheetParser,
  [SupportedMimeType.Markdown]: textParser,
  [SupportedMimeType.Text]: textParser,
}
