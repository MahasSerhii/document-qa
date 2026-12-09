import { Inject, Injectable } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'

import { AppLogger } from './app-logger.service'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { DocumentsRepository } from '../repositories/documents.repository'
import { ChatTurnsRepository } from '../repositories/chat-turns.repository'
import { QueriesRepository } from '../repositories/queries.repository'
import { SECONDS_PER_HOUR } from '../utils/time.util'

const STUCK_AFTER_MINUTES = 30
const ORPHAN_AFTER_MINUTES = 60
const STUCK_MESSAGE = 'Processing was interrupted, upload the document again'

@Injectable()
export class MaintenanceService {
  constructor(
    private readonly documents: DocumentsRepository,
    private readonly queries: QueriesRepository,
    private readonly chatTurns: ChatTurnsRepository,
    private readonly logger: AppLogger,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Cron(CronExpression.EVERY_30_MINUTES)
  async run(): Promise<void> {
    const failed = await this.documents.failStuck(STUCK_AFTER_MINUTES, STUCK_MESSAGE)
    const expired = await this.documents.removeExpired(
      this.config.DOCUMENT_TTL_DAYS,
      ORPHAN_AFTER_MINUTES,
    )
    const answers = await this.queries.removeOlderThan(this.config.QUERY_RETENTION_DAYS)
    const chats = await this.chatTurns.removeIdle(
      this.config.CHAT_HISTORY_TTL_HOURS * SECONDS_PER_HOUR,
    )
    if (failed + expired + answers + chats > 0) {
      this.logger.event('maintenance_done', { failed, expired, answers, chats })
    }
  }
}
