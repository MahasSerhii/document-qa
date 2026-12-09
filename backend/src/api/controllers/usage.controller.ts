import { Controller, Get } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'

import { API_ROUTES } from '../../constants/api.constants'
import { UsageService } from '../../services/usage.service'
import { ApiEndpoint } from '../docs/api-docs'
import { UsageSummarySchema } from '../responses/usage-summary.response'
import type { UsageSummary } from '../responses/usage-summary.response'

@ApiTags('usage')
@Controller(API_ROUTES.usage.slice(1))
export class UsageController {
  constructor(private readonly service: UsageService) {}

  @Get()
  @ApiEndpoint({
    summary: 'Token and cost totals for today and this month',
    description:
      'Totals for every model call this server made (embeddings, answers, transcription). There are no accounts, so the numbers are shared by all visitors.',
    response: UsageSummarySchema,
  })
  summary(): Promise<UsageSummary> {
    return this.service.summary()
  }
}
