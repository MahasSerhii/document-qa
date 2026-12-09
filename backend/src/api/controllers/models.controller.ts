import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import type { FastifyRequest } from 'fastify'
import { API_ROUTES, LLM_API_KEY_HEADER } from '../../constants/api.constants'
import { ModelListRequestSchema } from '../requests/model-list.request'
import type { ModelListRequest } from '../requests/model-list.request'
import { ModelListSchema } from '../responses/model-list.response'
import type { ModelList } from '../responses/model-list.response'
import { ModelOptionsSchema } from '../responses/model-options.response'
import type { ModelOptions } from '../responses/model-options.response'

import { ApiEndpoint } from '../docs/api-docs'

import { headerValue } from '../decorators/header-value'
import { ZodValidationPipe } from '../pipes/zod-validation.pipe'

import { ModelListerService } from '../../services/model-lister.service'
import { ModelsService } from '../../services/models.service'

@ApiTags('models')
@Controller(API_ROUTES.models.slice(1))
export class ModelsController {
  constructor(
    private readonly service: ModelsService,
    private readonly lister: ModelListerService,
  ) {}

  @Get()
  @ApiEndpoint({
    summary: 'Models the answer can be written with',
    description:
      'Server default, local Ollama models (when installed), and cloud providers that need your own API key.',
    response: ModelOptionsSchema,
  })
  options(): Promise<ModelOptions> {
    return this.service.options()
  }

  @Post('list')
  @HttpCode(HttpStatus.OK)
  @ApiEndpoint({
    summary: 'List the models your own API key can use',
    description:
      'Asks the provider itself (OpenAI, Anthropic or an OpenAI-compatible server) with the key from the x-llm-api-key header. The key is used for this one call and never stored.',
    body: ModelListRequestSchema,
    response: ModelListSchema,
    errors: [HttpStatus.BAD_REQUEST, HttpStatus.BAD_GATEWAY],
  })
  async list(
    @Body(new ZodValidationPipe(ModelListRequestSchema)) body: ModelListRequest,
    @Req() request: FastifyRequest,
  ): Promise<ModelList> {
    return { models: await this.lister.list(body, headerValue(request, LLM_API_KEY_HEADER)) }
  }
}
