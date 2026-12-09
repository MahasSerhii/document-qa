import { Controller, Get } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { API_ROUTES } from '../../constants/api.constants'

import { ApiEndpoint } from '../docs/api-docs'

import { HealthService } from '../../services/health.service'
import type { HealthStatus } from '../responses/health-status.response'

@ApiTags('health')
@Controller(API_ROUTES.health.slice(1))
export class HealthController {
  constructor(private readonly service: HealthService) {}

  @Get()
  @ApiEndpoint({ summary: 'Database status' })
  check(): Promise<HealthStatus> {
    return this.service.check()
  }
}
