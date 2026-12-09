import type {
  UsageByKind,
  UsageByModel,
  UsageDay,
  UsageSummary,
  UsageTotals,
} from '../api/responses/usage-summary.response'

export enum UsagePeriod {
  Today = 'today',
  Month = 'month',
}

export interface UsageRow extends UsageTotals {
  period: UsagePeriod
  kind: string
}

const EMPTY: UsageTotals = { calls: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 }

const add = (left: UsageTotals, right: UsageTotals): UsageTotals => ({
  calls: left.calls + right.calls,
  tokensIn: left.tokensIn + right.tokensIn,
  tokensOut: left.tokensOut + right.tokensOut,
  costUsd: left.costUsd + right.costUsd,
})

const totalsOf = (rows: UsageRow[], period: UsagePeriod): UsageTotals =>
  rows.filter((row) => row.period === period).reduce<UsageTotals>(add, EMPTY)

const byTokens = (left: UsageTotals, right: UsageTotals): number =>
  right.tokensIn + right.tokensOut - (left.tokensIn + left.tokensOut)

export interface UsageDetails {
  periods: UsageRow[]
  monthByModel: UsageByModel[]
  daily: UsageDay[]
  monthlyBudgetUsd: number
}

export const summarizeUsage = ({
  periods: rows,
  monthByModel,
  daily,
  monthlyBudgetUsd,
}: UsageDetails): UsageSummary => {
  const monthByKind: UsageByKind[] = rows
    .filter((row) => row.period === UsagePeriod.Month)
    .map(({ kind, calls, tokensIn, tokensOut, costUsd }) => ({
      kind,
      calls,
      tokensIn,
      tokensOut,
      costUsd,
    }))
    .sort(byTokens)
  return {
    today: totalsOf(rows, UsagePeriod.Today),
    month: totalsOf(rows, UsagePeriod.Month),
    monthByKind,
    monthByModel: [...monthByModel].sort(byTokens),
    daily,
    monthlyBudgetUsd,
  }
}
