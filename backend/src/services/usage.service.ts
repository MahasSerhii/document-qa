import { Inject, Injectable } from '@nestjs/common'

import type { UsageSummary } from '../api/responses/usage-summary.response'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { UsageRepository } from '../repositories/usage.repository'
import { summarizeUsage } from '../utils/usage-summary'

const CHART_DAYS = 14

@Injectable()
export class UsageService {
  constructor(
    private readonly repository: UsageRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async summary(): Promise<UsageSummary> {
    const [periods, monthByModel, daily] = await Promise.all([
      this.repository.periodTotals(),
      this.repository.monthByModel(),
      this.repository.lastDays(CHART_DAYS),
    ])
    return summarizeUsage({
      periods,
      monthByModel,
      daily,
      monthlyBudgetUsd: this.config.MONTHLY_BUDGET_USD,
    })
  }
}
