import { z } from 'zod'

const UsageTotalsSchema = z
  .object({
    calls: z.number().int().nonnegative(),
    tokensIn: z.number().int().nonnegative(),
    tokensOut: z.number().int().nonnegative(),
    costUsd: z.number().nonnegative(),
  })
  .meta({ id: 'UsageTotals' })

const UsageByKindSchema = UsageTotalsSchema.extend({ kind: z.string() }).meta({
  id: 'UsageByKind',
})

const UsageByModelSchema = UsageByKindSchema.extend({ model: z.string() }).meta({
  id: 'UsageByModel',
})

const UsageDaySchema = UsageTotalsSchema.extend({ day: z.string() }).meta({ id: 'UsageDay' })

export const UsageSummarySchema = z
  .object({
    today: UsageTotalsSchema,
    month: UsageTotalsSchema,
    monthByKind: z.array(UsageByKindSchema),
    monthByModel: z.array(UsageByModelSchema),
    daily: z.array(UsageDaySchema),
    monthlyBudgetUsd: z.number().nonnegative(),
  })
  .meta({ id: 'UsageSummary' })

export type UsageTotals = z.infer<typeof UsageTotalsSchema>
export type UsageByKind = z.infer<typeof UsageByKindSchema>
export type UsageByModel = z.infer<typeof UsageByModelSchema>
export type UsageDay = z.infer<typeof UsageDaySchema>
export type UsageSummary = z.infer<typeof UsageSummarySchema>
