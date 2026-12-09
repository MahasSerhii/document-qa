import { Controller, Get, HttpStatus, Param, ParseUUIDPipe } from '@nestjs/common'
import { ApiHeader, ApiTags } from '@nestjs/swagger'
import { API_ROUTES, SESSION_HEADER } from '../../constants/api.constants'
import { OwnerId } from '../decorators/owner-id.decorator'
import { QueryDtoSchema } from '../responses/chat.response'
import type { QueryDto } from '../responses/chat.response'

import { ApiEndpoint } from '../docs/api-docs'

import { QueriesService } from '../../services/queries.service'

@ApiTags('chat')
@ApiHeader({ name: SESSION_HEADER, required: true })
@Controller(API_ROUTES.queries.slice(1))
export class QueriesController {
  constructor(private readonly service: QueriesService) {}

  @Get(':id')
  @ApiEndpoint({
    summary: 'Get a stored answer with its citations and retrieved chunks',
    response: QueryDtoSchema,
    errors: [HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND],
  })
  get(@OwnerId() ownerId: string, @Param('id', new ParseUUIDPipe()) id: string): Promise<QueryDto> {
    return this.service.get(ownerId, id)
  }
}
