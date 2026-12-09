import { Module } from '@nestjs/common'

import { ChatTurnsRepository } from '../repositories/chat-turns.repository'
import { DefaultDocumentService } from '../services/default-document.service'
import { DocumentsController } from '../api/controllers/documents.controller'
import { DocumentsRepository } from '../repositories/documents.repository'
import { DocumentsService } from '../services/documents.service'
import { MaintenanceService } from '../services/maintenance.service'
import { QueriesRepository } from '../repositories/queries.repository'
import { IngestJobsRepository } from '../repositories/ingest-jobs.repository'
import { IngestionPipeline } from '../services/ingestion.pipeline'
import { IngestionWorker } from '../services/ingestion.worker'
import { UploadCleanupService } from '../services/upload-cleanup.service'
import { UrlFetcherService } from '../services/url-fetcher.service'

@Module({
  controllers: [DocumentsController],
  providers: [
    DefaultDocumentService,
    ChatTurnsRepository,
    DocumentsRepository,
    DocumentsService,
    IngestionPipeline,
    IngestJobsRepository,
    IngestionWorker,
    MaintenanceService,
    QueriesRepository,
    UploadCleanupService,
    UrlFetcherService,
  ],
  exports: [DocumentsRepository, IngestionPipeline],
})
export class DocumentsModule {}
