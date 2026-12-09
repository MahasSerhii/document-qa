import { Injectable } from '@nestjs/common'
import { Interval } from '@nestjs/schedule'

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
  ) {}

  @Interval(POLL_INTERVAL_MS)
  async poll(): Promise<void> {
    if (this.running) return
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
