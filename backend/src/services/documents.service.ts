import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { Inject, Injectable } from '@nestjs/common'
import { DocumentSourceType } from '../constants/api.enums'
import { DOCUMENT_TITLE_MAX_LENGTH, SOURCE_REF_MAX_LENGTH } from '../constants/documents.constants'
import type { DocumentDto, DocumentPreview } from '../api/responses/document.response'

import {
  DocumentNotFoundException,
  DocumentProtectedException,
  CapacityReachedException,
  TooManyDocumentsException,
} from '../exceptions'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'

import { UPLOAD_FILE_MODE } from '../constants/documents.constants'
import { DocumentsRepository } from '../repositories/documents.repository'
import { IngestJobsRepository } from '../repositories/ingest-jobs.repository'
import type { DocumentLimits, NewDocument } from '../repositories/documents.repository'
import { IngestJobKind } from '../models/documents.models'
import type { IngestJob } from '../models/documents.models'
import { detectMimeType, titleFromFilename } from '../utils/file-type.util'
import { assertPublicUrl } from '../utils/safe-fetch'

@Injectable()
export class DocumentsService {
  constructor(
    private readonly repository: DocumentsRepository,
    private readonly jobs: IngestJobsRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  list(ownerId: string): Promise<DocumentDto[]> {
    return this.repository.list(ownerId)
  }

  async acceptFile(ownerId: string, filename: string, buffer: Buffer): Promise<DocumentDto> {
    const mimeType = detectMimeType(filename, buffer)
    const document = await this.createWithinLimits({
      title: titleFromFilename(filename).slice(0, DOCUMENT_TITLE_MAX_LENGTH),
      sourceType: DocumentSourceType.File,
      sourceRef: filename.slice(0, SOURCE_REF_MAX_LENGTH),
      ownerId,
    })
    const path = join(this.config.UPLOAD_DIR, randomUUID())
    try {
      await mkdir(this.config.UPLOAD_DIR, { recursive: true })
      await writeFile(path, buffer, { mode: UPLOAD_FILE_MODE })
      await this.enqueue({ kind: IngestJobKind.File, documentId: document.id, path, mimeType })
    } catch (error) {
      await this.repository.remove(document.id, ownerId)
      await unlink(path).catch(() => undefined)
      throw error
    }
    return document
  }

  async acceptUrl(ownerId: string, rawUrl: string): Promise<DocumentDto> {
    const url = new URL(rawUrl)
    assertPublicUrl(url)
    const document = await this.createWithinLimits({
      title: url.hostname,
      sourceType: DocumentSourceType.Url,
      sourceRef: url.toString().slice(0, SOURCE_REF_MAX_LENGTH),
      ownerId,
    })
    try {
      await this.enqueue({ kind: IngestJobKind.Url, documentId: document.id, url: url.toString() })
    } catch (error) {
      await this.repository.remove(document.id, ownerId)
      throw error
    }
    return document
  }

  async remove(ownerId: string, id: string): Promise<void> {
    await this.findChangeable(ownerId, id)
    if (!(await this.repository.remove(id, ownerId))) throw new DocumentNotFoundException(id)
  }

  async updateDescription(ownerId: string, id: string, description: string): Promise<DocumentDto> {
    await this.findChangeable(ownerId, id)
    await this.repository.updateDescription(id, ownerId, description || null)
    return this.existing(ownerId, id)
  }

  async preview(ownerId: string, id: string): Promise<DocumentPreview> {
    const preview = await this.repository.findPreview(id, ownerId)
    if (!preview) throw new DocumentNotFoundException(id)
    return preview
  }

  async setActive(ownerId: string, id: string, active: boolean): Promise<DocumentDto> {
    await this.existing(ownerId, id)
    await this.repository.setActive(id, ownerId, active)
    return this.existing(ownerId, id)
  }

  private async existing(ownerId: string, id: string): Promise<DocumentDto> {
    const document = await this.repository.findById(id, ownerId)
    if (!document) throw new DocumentNotFoundException(id)
    return document
  }

  private async findChangeable(ownerId: string, id: string): Promise<DocumentDto> {
    const document = await this.existing(ownerId, id)
    if (document.isDefault) throw new DocumentProtectedException()
    return document
  }

  private async createWithinLimits(input: NewDocument): Promise<DocumentDto> {
    const limits: DocumentLimits = {
      perOwner: this.config.MAX_DOCUMENTS,
      total: this.config.MAX_TOTAL_DOCUMENTS,
    }
    const document = await this.repository.create(input, limits)
    if (document) return document
    const owned = await this.repository.countOwned(input.ownerId)
    if (owned >= limits.perOwner) throw new TooManyDocumentsException(limits.perOwner)
    throw new CapacityReachedException()
  }

  private async enqueue(job: IngestJob): Promise<void> {
    await this.jobs.enqueue(job)
  }
}
