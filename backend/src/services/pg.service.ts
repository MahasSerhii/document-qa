import { Inject, Injectable } from '@nestjs/common'
import type { OnModuleDestroy } from '@nestjs/common'
import { Pool } from 'pg'
import type { QueryResultRow } from 'pg'

import type { SqlParam } from '../models/json.types'
import { AppLogger } from './app-logger.service'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'

const POOL_MAX = 10
const STATEMENT_TIMEOUT_MS = 30000
const IDLE_TIMEOUT_MS = 30000

@Injectable()
export class PgService implements OnModuleDestroy {
  private readonly pool: Pool

  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly logger: AppLogger,
  ) {
    this.pool = new Pool({
      connectionString: config.DATABASE_URL,
      max: POOL_MAX,
      idleTimeoutMillis: IDLE_TIMEOUT_MS,
      statement_timeout: STATEMENT_TIMEOUT_MS,
    })
    this.pool.on('error', (error) => this.logger.error(`Database pool error: ${error.message}`))
  }

  async query<Row extends QueryResultRow>(sql: string, params: SqlParam[] = []): Promise<Row[]> {
    const result = await this.pool.query<Row>(sql, params)
    return result.rows
  }

  async queryOne<Row extends QueryResultRow>(
    sql: string,
    params: SqlParam[] = [],
  ): Promise<Row | null> {
    const rows = await this.query<Row>(sql, params)
    return rows[0] ?? null
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end()
  }
}
