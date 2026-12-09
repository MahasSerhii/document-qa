import { Injectable } from '@nestjs/common'

import { PgService } from './pg.service'

import type { HealthStatus } from '../api/responses/health-status.response'

@Injectable()
export class HealthService {
  constructor(private readonly db: PgService) {}

  async check(): Promise<HealthStatus> {
    const database = await this.db.query('SELECT 1').then(
      () => true,
      () => false,
    )
    return { status: database ? 'ok' : 'degraded', database }
  }
}
