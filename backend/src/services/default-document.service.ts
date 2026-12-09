import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { Inject, Injectable } from '@nestjs/common'
import type { OnApplicationBootstrap } from '@nestjs/common'
import { DocumentSourceType, DocumentStatus } from '../constants/api.enums'
import { SupportedMimeType } from '../constants/enums.constants'
import type { DocumentDto } from '../api/responses/document.response'

import { IngestionFailedException } from '../exceptions'
import { AppLogger } from './app-logger.service'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'

import {
  DEFAULT_DOCUMENT_FILENAME,
  DEFAULT_DOCUMENT_TEXT,
  DEFAULT_DOCUMENT_TITLE,
} from '../constants/default-document.content'
import { UPLOAD_FILE_MODE } from '../constants/documents.constants'
import { DocumentsRepository } from '../repositories/documents.repository'
import { IngestJobKind } from '../models/documents.models'
import { IngestionPipeline } from './ingestion.pipeline'

const WHITESPACE_RUN = /\s+/g

const sameText = (left: string, right: string): boolean =>
  left.replace(WHITESPACE_RUN, ' ').trim() === right.replace(WHITESPACE_RUN, ' ').trim()

@Injectable()
export class DefaultDocumentService implements OnApplicationBootstrap {
  constructor(
    private readonly repository: DocumentsRepository,
    private readonly pipeline: IngestionPipeline,
    private readonly logger: AppLogger,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  onApplicationBootstrap(): void {
    void this.ensure().catch((error: Error) =>
      this.logger.warn(`Default document not created: ${error.message}`),
    )
  }

  async ensure(): Promise<void> {
    const existing = await this.repository.findDefault()
    if (existing && (await this.isCurrent(existing))) return
    if (existing) await this.repository.removeDefault(existing.id)

    await mkdir(this.config.UPLOAD_DIR, { recursive: true })
    const path = join(this.config.UPLOAD_DIR, randomUUID())
    await writeFile(path, DEFAULT_DOCUMENT_TEXT, { mode: UPLOAD_FILE_MODE })
    const document = await this.repository.create({
      title: DEFAULT_DOCUMENT_TITLE,
      sourceType: DocumentSourceType.File,
      sourceRef: DEFAULT_DOCUMENT_FILENAME,
      ownerId: null,
      isDefault: true,
    })
    if (!document) throw new IngestionFailedException('The built-in document could not be saved')
    await this.pipeline.run({
      kind: IngestJobKind.File,
      documentId: document.id,
      path,
      mimeType: SupportedMimeType.Markdown,
    })
  }

  private async isCurrent(existing: DocumentDto): Promise<boolean> {
    if (existing.status === DocumentStatus.Failed) return false
    if (existing.status !== DocumentStatus.Ready) return true
    const stored = await this.repository.findStoredContent(existing.id)
    return stored !== null && sameText(stored, DEFAULT_DOCUMENT_TEXT)
  }
}
