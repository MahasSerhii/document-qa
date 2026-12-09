import mammoth from 'mammoth'
import pdfParse from 'pdf-parse'
import { SupportedMimeType } from '../constants/enums.constants'

import { IngestionFailedException } from '../exceptions'
import type { ParsedPage } from '../models/documents.models'

import { parseSpreadsheet } from './spreadsheet.parser'

export interface DocumentParser {
  parse(buffer: Buffer): Promise<ParsedPage[]>
}

const pdfParser: DocumentParser = {
  async parse(buffer) {
    const pages: ParsedPage[] = []
    await pdfParse(buffer, {
      pagerender: async (pageData) => {
        const content = await pageData.getTextContent()
        const text = content.items.map((item: { str: string }) => item.str).join(' ')
        pages.push({ page: pages.length + 1, text })
        return text
      },
    })
    return pages
  },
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

const imageParser: DocumentParser = {
  parse() {
    return Promise.reject(
      new IngestionFailedException('Images are read by the parser service: set PARSER_URL'),
    )
  },
}

export const PARSERS: Record<SupportedMimeType, DocumentParser> = {
  [SupportedMimeType.Pdf]: pdfParser,
  [SupportedMimeType.Png]: imageParser,
  [SupportedMimeType.Jpeg]: imageParser,
  [SupportedMimeType.Webp]: imageParser,
  [SupportedMimeType.Docx]: docxParser,
  [SupportedMimeType.Xls]: spreadsheetParser,
  [SupportedMimeType.Xlsx]: spreadsheetParser,
  [SupportedMimeType.Markdown]: textParser,
  [SupportedMimeType.Text]: textParser,
}
