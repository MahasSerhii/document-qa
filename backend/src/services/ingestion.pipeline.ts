import { readFile, unlink } from 'node:fs/promises'

import { Inject, Injectable } from '@nestjs/common'
import { DocumentStatus } from '../constants/api.enums'
import { PARSER_TIMEOUT_MS } from '../constants/documents.constants'

import { AppException, IngestionFailedException } from '../exceptions'
import { AppLogger } from './app-logger.service'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { LlmService } from './llm.service'

import { DocumentsRepository } from '../repositories/documents.repository'
import { SupportedMimeType } from '../constants/enums.constants'
import { IngestJobKind } from '../models/documents.models'
import type { IngestJob, ParsedPage } from '../models/documents.models'
import { assertArchiveWithinLimits, assertTextWithinLimits } from '../utils/document-limits'
import { PARSERS } from '../utils/document-parsers'
import { REMOTE_EXTENSIONS, parseWithService } from '../utils/remote-parser'
import { chunkPages } from '../utils/chunker'
import { detectTextSearchConfig } from '../utils/text-language'
import { maskPii, totalMasked } from '../utils/pii-masker'
import { UrlFetcherService } from './url-fetcher.service'

const EMBED_BATCH_SIZE = 64
const ARCHIVE_TYPES = new Set([SupportedMimeType.Docx, SupportedMimeType.Xlsx])
const GENERIC_FAILURE = 'The document could not be processed'
const PAGE_SEPARATOR = '\n\n'

const pagesToText = (pages: ParsedPage[]): string =>
  pages
    .map((page) => page.text.trim())
    .filter(Boolean)
    .join(PAGE_SEPARATOR)

@Injectable()
export class IngestionPipeline {
  constructor(
    private readonly documents: DocumentsRepository,
    private readonly llm: LlmService,
    private readonly urlFetcher: UrlFetcherService,
    private readonly logger: AppLogger,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async run(job: IngestJob): Promise<void> {
    await this.documents.updateStatus(job.documentId, DocumentStatus.Processing)
    try {
      const pages = await this.readPages(job)
      assertTextWithinLimits(pages, {
        maxUnzippedBytes: this.config.MAX_UNZIPPED_BYTES,
        maxExtractedChars: this.config.MAX_EXTRACTED_CHARS,
        maxPages: this.config.MAX_DOCUMENT_PAGES,
      })
      await this.documents.setContent(job.documentId, pagesToText(pages))
      await this.indexPages(job.documentId, pages)
      await this.documents.updateStatus(job.documentId, DocumentStatus.Ready)
    } catch (error) {
      const message = error instanceof AppException ? error.message : GENERIC_FAILURE
      this.logger.error(
        `Ingestion failed for ${job.documentId}: ${error instanceof Error ? error.message : message}`,
      )
      await this.documents.updateStatus(job.documentId, DocumentStatus.Failed, message)
    } finally {
      if (job.kind === IngestJobKind.File) await unlink(job.path).catch(() => undefined)
    }
  }

  private async readPages(job: IngestJob): Promise<ParsedPage[]> {
    if (job.kind === IngestJobKind.Url) {
      const page = await this.urlFetcher.fetchPage(job.url)
      await this.documents.updateTitle(job.documentId, page.title)
      return [{ page: null, text: page.text }]
    }
    const buffer = await readFile(job.path)
    if (ARCHIVE_TYPES.has(job.mimeType))
      assertArchiveWithinLimits(buffer, this.config.MAX_UNZIPPED_BYTES)
    const extension = REMOTE_EXTENSIONS[job.mimeType]
    if (extension && this.config.PARSER_URL)
      return parseWithService(this.config.PARSER_URL, extension, buffer, PARSER_TIMEOUT_MS)
    return PARSERS[job.mimeType].parse(buffer)
  }

  private async indexPages(documentId: string, pages: ParsedPage[]): Promise<void> {
    const chunks = chunkPages(pages, {
      size: this.config.CHUNK_SIZE,
      overlap: this.config.CHUNK_OVERLAP,
    })
    if (chunks.length === 0)
      throw new IngestionFailedException('The document contains no readable text')

    const inputs = chunks.map((chunk) => this.maskForModel(chunk.content))
    const embeddings: number[][] = []
    for (let start = 0; start < inputs.length; start += EMBED_BATCH_SIZE) {
      const batch = await this.llm.embed(inputs.slice(start, start + EMBED_BATCH_SIZE))
      embeddings.push(...batch.value)
    }
    const searchConfig = detectTextSearchConfig(chunks.map((chunk) => chunk.content).join(' '))
    await this.documents.insertChunks(documentId, chunks, embeddings, searchConfig)
  }

  private maskForModel(text: string): string {
    if (!this.config.PII_MASKING_ENABLED) return text
    const { text: masked, counts } = maskPii(text)
    const total = totalMasked(counts)
    if (total > 0) this.logger.event('pii_masked', { ...counts, total })
    return masked
  }
}
