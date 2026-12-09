import { readdir, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'

import { Inject, Injectable } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'

import { AppLogger } from './app-logger.service'
import { ONE_HOUR_MS, nowMs } from '../utils/time.util'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'

const MAX_AGE_MS = ONE_HOUR_MS

@Injectable()
export class UploadCleanupService {
  constructor(
    private readonly logger: AppLogger,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async removeStaleUploads(): Promise<number> {
    const names = await readdir(this.config.UPLOAD_DIR).catch(() => [])
    let removed = 0
    for (const name of names) {
      const path = join(this.config.UPLOAD_DIR, name)
      const info = await stat(path)
      if (nowMs() - info.mtimeMs > MAX_AGE_MS) {
        await unlink(path)
        removed += 1
      }
    }
    if (removed > 0) this.logger.event('uploads_cleaned', { removed })
    return removed
  }
}
