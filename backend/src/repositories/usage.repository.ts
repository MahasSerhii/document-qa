import { Injectable } from '@nestjs/common'

import { PgService } from '../services/pg.service'

import type { LlmCallRecord } from '../models/llm.models'

export interface DailyCostRow {
  day: string
  calls: number
  costUsd: number
}

@Injectable()
export class UsageRepository {
  constructor(private readonly db: PgService) {}

  async record(call: LlmCallRecord): Promise<void> {
    await this.db.query(
      `INSERT INTO llm_usage (kind, model, tokens_in, tokens_out, cost_usd, latency_ms)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [call.kind, call.model, call.tokensIn, call.tokensOut, call.costUsd, call.latencyMs],
    )
  }

  async monthToDateCostUsd(): Promise<number> {
    const row = await this.db.queryOne<{ total: number }>(
      `SELECT COALESCE(SUM(cost_usd), 0)::float AS total
       FROM llm_usage WHERE created_at >= date_trunc('month', now())`,
    )
    return row?.total ?? 0
  }

  async dailyCosts(days: number): Promise<DailyCostRow[]> {
    return this.db.query<DailyCostRow>(
      `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
              COUNT(*)::int AS calls,
              SUM(cost_usd)::float AS "costUsd"
       FROM llm_usage
       WHERE created_at >= now() - ($1::int * interval '1 day')
       GROUP BY 1 ORDER BY 1 DESC`,
      [days],
    )
  }
}
