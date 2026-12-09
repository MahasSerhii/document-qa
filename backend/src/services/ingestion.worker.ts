import { Inject, Injectable } from '@nestjs/common'
import { Interval } from '@nestjs/schedule'

import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { shouldPollQueue } from '../utils/ingest-role'
import { isWorkerProcess } from '../utils/process-role'
import { IngestJobsRepository } from '../repositories/ingest-jobs.repository'
import { AppLogger } from './app-logger.service'
import { IngestionPipeline } from './ingestion.pipeline'

const POLL_INTERVAL_MS = 1000

@Injectable()
export class IngestionWorker {
  private running = false

  constructor(
    private readonly jobs: IngestJobsRepository,
    private readonly pipeline: IngestionPipeline,
    private readonly logger: AppLogger,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Interval(POLL_INTERVAL_MS)
  async poll(): Promise<void> {
    if (this.running || !shouldPollQueue(this.config.INGEST_MODE, isWorkerProcess())) return
    this.running = true
    try {
      for (let job = await this.jobs.claim(); job; job = await this.jobs.claim()) {
        await this.pipeline.run(job).catch((error: Error) => {
          this.logger.error(`Ingestion job failed: ${error.message}`)
        })
      }
    } catch (error) {
      this.logger.error(
        `Ingestion queue error: ${error instanceof Error ? error.message : 'unknown error'}`,
      )
    } finally {
      this.running = false
    }
  }
}
