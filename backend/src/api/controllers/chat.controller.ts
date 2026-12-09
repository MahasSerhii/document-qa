import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common'
import { ApiHeader, ApiTags } from '@nestjs/swagger'
import { API_ROUTES, LLM_API_KEY_HEADER, SESSION_HEADER } from '../../constants/api.constants'
import { ChatRequestSchema } from '../requests/chat.request'
import { ChatHistorySchema, StreamEventSchema } from '../responses/chat.response'
import type { ChatRequest } from '../requests/chat.request'
import type { ChatHistory } from '../responses/chat.response'
import type { FastifyReply, FastifyRequest } from 'fastify'

import { ApiEndpoint, ApiEventStream } from '../docs/api-docs'
import { headerValue } from '../decorators/header-value'
import { OwnerId, readOwnerId } from '../decorators/owner-id.decorator'
import { ZodValidationPipe } from '../pipes/zod-validation.pipe'
import { pipeEvents } from '../../utils/sse.util'

import { ChatHistoryService } from '../../services/chat-history.service'
import { ChatService } from '../../services/chat.service'

@ApiTags('chat')
@ApiHeader({ name: SESSION_HEADER, required: true })
@Controller(API_ROUTES.chat.slice(1))
export class ChatController {
  constructor(
    private readonly service: ChatService,
    private readonly history: ChatHistoryService,
  ) {}

  @Post()
  @ApiEventStream(StreamEventSchema)
  @ApiEndpoint({
    summary: 'Ask a question about the uploaded documents',
    description:
      'Streams server-sent events: meta, token (repeated), citations, done. Errors before streaming use the normal error body; errors during streaming arrive as an error event.',
    body: ChatRequestSchema,
    errors: [HttpStatus.BAD_REQUEST, HttpStatus.BAD_GATEWAY, HttpStatus.SERVICE_UNAVAILABLE],
  })
  async chat(
    @OwnerId() ownerId: string,
    @Body(new ZodValidationPipe(ChatRequestSchema)) body: ChatRequest,
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const abort = new AbortController()
    const session = await this.service.ask(
      body,
      abort.signal,
      ownerId,
      headerValue(request, LLM_API_KEY_HEADER),
    )
    await pipeEvents(request, reply, session.events, () => abort.abort())
  }

  @Get('history')
  @ApiEndpoint({
    summary: 'The remembered conversation of this browser session',
    description: `Identified by the ${SESSION_HEADER} header; empty when the id is missing or the conversation expired.`,
    response: ChatHistorySchema,
  })
  async conversation(@Req() request: FastifyRequest): Promise<ChatHistory> {
    const sessionId = readOwnerId(request)
    return { turns: sessionId ? await this.history.load(sessionId) : [] }
  }

  @Delete('history')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiEndpoint({
    summary: 'Forget the conversation of this browser session',
    status: HttpStatus.NO_CONTENT,
  })
  async forget(@Req() request: FastifyRequest): Promise<void> {
    const sessionId = readOwnerId(request)
    if (sessionId) await this.history.clear(sessionId)
  }
}
