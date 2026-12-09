import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { UsageRepository } from '../repositories/usage.repository'

import { runScript } from './app-context'

const REPORT_DAYS = 30
const COST_DECIMALS = 4

runScript(async (app) => {
  const usage = app.get(UsageRepository)
  const config = app.get<AppConfig>(APP_CONFIG)
  const rows = await usage.dailyCosts(REPORT_DAYS)
  const month = await usage.monthToDateCostUsd()

  process.stdout.write('| day | calls | cost (USD) |\n| --- | --- | --- |\n')
  for (const row of rows)
    process.stdout.write(`| ${row.day} | ${row.calls} | ${row.costUsd.toFixed(COST_DECIMALS)} |\n`)
  process.stdout.write(
    `\nMonth to date: ${month.toFixed(COST_DECIMALS)} of ${config.MONTHLY_BUDGET_USD} USD budget\n`,
  )
})
