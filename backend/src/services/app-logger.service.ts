import { Inject, Injectable } from '@nestjs/common'
import type { LoggerService } from '@nestjs/common'
import { pino } from 'pino'
import type { Logger } from 'pino'

import { APP_CONFIG } from '../config/config'
import { NodeEnvironment } from '../config/env.schema'
import type { AppConfig } from '../config/env.schema'
import type { LogFields } from '../models/json.types'

const SILENT_LEVEL = 'silent'
const DEFAULT_LEVEL = 'info'

@Injectable()
export class AppLogger implements LoggerService {
  private readonly logger: Logger

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.logger = pino({
      level: config.NODE_ENV === NodeEnvironment.Test ? SILENT_LEVEL : DEFAULT_LEVEL,
    })
  }

  event(message: string, fields: LogFields = {}): void {
    this.logger.info(fields, message)
  }

  log(message: string): void {
    this.logger.info(message)
  }

  error(message: string, stack?: string): void {
    this.logger.error({ stack }, message)
  }

  warn(message: string): void {
    this.logger.warn(message)
  }

  debug(message: string): void {
    this.logger.debug(message)
  }
}
