import { Injectable } from '@nestjs/common'

import { PgService } from '../services/pg.service'

import type { LlmCallRecord } from '../models/llm.models'
import type { UsageByModel, UsageDay } from '../api/responses/usage-summary.response'
import type { UsageRow } from '../utils/usage-summary'

const MONTH_START = `date_trunc('month', now())`
const sums = (alias: string): string => {
  const prefix = alias ? `${alias}.` : ''
  return `COALESCE(SUM(${prefix}tokens_in), 0)::float AS "tokensIn",
              COALESCE(SUM(${prefix}tokens_out), 0)::float AS "tokensOut",
              COALESCE(SUM(${prefix}cost_usd), 0)::float AS "costUsd"`
}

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
       FROM llm_usage WHERE created_at >= ${MONTH_START}`,
    )
    return row?.total ?? 0
  }

  async periodTotals(): Promise<UsageRow[]> {
    return this.db.query<UsageRow>(
      `SELECT p.period, u.kind,
              COUNT(*)::int AS calls,
              ${sums('u')}
       FROM llm_usage u
       JOIN (VALUES ('today', date_trunc('day', now())),
                    ('month', ${MONTH_START})) AS p(period, since)
         ON u.created_at >= p.since
       GROUP BY p.period, u.kind`,
    )
  }

  async monthByModel(): Promise<UsageByModel[]> {
    return this.db.query<UsageByModel>(
      `SELECT model, kind,
              COUNT(*)::int AS calls,
              ${sums('')}
       FROM llm_usage WHERE created_at >= ${MONTH_START}
       GROUP BY model, kind`,
    )
  }

  async lastDays(days: number): Promise<UsageDay[]> {
    return this.db.query<UsageDay>(
      `SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
              COUNT(u.id)::int AS calls,
              ${sums('u')}
       FROM generate_series(date_trunc('day', now()) - (($1::int - 1) * interval '1 day'),
                            date_trunc('day', now()), interval '1 day') AS d(day)
       LEFT JOIN llm_usage u ON u.created_at >= d.day AND u.created_at < d.day + interval '1 day'
       GROUP BY d.day ORDER BY d.day`,
      [days],
    )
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
