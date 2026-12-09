import type { PGlite } from '@electric-sql/pglite'

import { UsageKind } from '../models/llm.models'
import { UsageRepository } from '../repositories/usage.repository'
import { UsagePeriod, summarizeUsage } from '../utils/usage-summary'
import type { UsageRow } from '../utils/usage-summary'
import { createTestDatabase } from './pglite.helper'

const row = (period: UsagePeriod, kind: string, tokensIn: number, tokensOut: number): UsageRow => ({
  period,
  kind,
  calls: 1,
  tokensIn,
  tokensOut,
  costUsd: 0.5,
})

describe('summarizeUsage', () => {
  it('adds the rows of each period and sorts the month by tokens', () => {
    const summary = summarizeUsage({
      periods: [
        row(UsagePeriod.Today, 'chat', 100, 20),
        row(UsagePeriod.Today, 'embedding', 50, 0),
        row(UsagePeriod.Month, 'embedding', 500, 0),
        row(UsagePeriod.Month, 'chat', 900, 300),
      ],
      monthByModel: [
        { model: 'small', kind: 'chat', calls: 1, tokensIn: 10, tokensOut: 0, costUsd: 0 },
        { model: 'big', kind: 'chat', calls: 1, tokensIn: 900, tokensOut: 300, costUsd: 0.4 },
      ],
      daily: [],
      monthlyBudgetUsd: 5,
    })
    expect(summary.monthByModel.map((item) => item.model)).toEqual(['big', 'small'])
    expect(summary.today).toEqual({ calls: 2, tokensIn: 150, tokensOut: 20, costUsd: 1 })
    expect(summary.month.tokensIn).toBe(1400)
    expect(summary.monthByKind.map((item) => item.kind)).toEqual(['chat', 'embedding'])
    expect(summary.monthlyBudgetUsd).toBe(5)
  })

  it('returns zeros when nothing was used', () => {
    const summary = summarizeUsage({
      periods: [],
      monthByModel: [],
      daily: [],
      monthlyBudgetUsd: 0,
    })
    expect(summary.today).toEqual({ calls: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 })
    expect(summary.monthByKind).toEqual([])
  })
})

describe('UsageRepository.periodTotals', () => {
  let db: PGlite
  let repository: UsageRepository

  beforeAll(async () => {
    const database = await createTestDatabase()
    db = database.db
    repository = new UsageRepository(database.pg)
    const call = { model: 'm', latencyMs: 1, costUsd: 0.1 }
    await repository.record({ ...call, kind: UsageKind.Chat, tokensIn: 10, tokensOut: 5 })
    await repository.record({ ...call, kind: UsageKind.Chat, tokensIn: 20, tokensOut: 5 })
    await repository.record({ ...call, kind: UsageKind.Embedding, tokensIn: 7, tokensOut: 0 })
    await db.query(
      `INSERT INTO llm_usage (kind, model, tokens_in, tokens_out, cost_usd, latency_ms, created_at)
       VALUES ('chat', 'm', 1000, 0, 1, 1, now() - interval '400 days')`,
    )
  })

  afterAll(async () => {
    await db.close()
  })

  it('groups today and this month by kind and ignores old calls', async () => {
    const summary = summarizeUsage({
      periods: await repository.periodTotals(),
      monthByModel: await repository.monthByModel(),
      daily: await repository.lastDays(3),
      monthlyBudgetUsd: 1,
    })
    expect(summary.today).toMatchObject({ calls: 3, tokensIn: 37, tokensOut: 10 })
    expect(summary.month.tokensIn).toBe(37)
    expect(summary.monthByKind.find((item) => item.kind === 'chat')?.calls).toBe(2)
    expect(summary.monthByModel).toHaveLength(2)
    expect(summary.monthByModel[0]?.model).toBe('m')
  })

  it('returns one zero-filled row per day, oldest first, ending today', async () => {
    const days = await repository.lastDays(3)
    expect(days).toHaveLength(3)
    expect(days.map((day) => day.day)).toEqual([...days.map((day) => day.day)].sort())
    expect(days.slice(0, 2).every((day) => day.calls === 0)).toBe(true)
    expect(days[2]).toMatchObject({ calls: 3, tokensIn: 37, tokensOut: 10 })
  })
})
