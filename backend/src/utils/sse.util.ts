import type { OutgoingHttpHeaders } from 'node:http'

import { HttpStatus } from '@nestjs/common'
import type { StreamEvent } from '../api/responses/chat.response'
import type { FastifyReply, FastifyRequest } from 'fastify'

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
}

const formatSse = (event: StreamEvent): string => `data: ${JSON.stringify(event)}\n\n`

export const pipeEvents = async (
  request: FastifyRequest,
  reply: FastifyReply,
  events: AsyncIterable<StreamEvent>,
  onClientClose: () => void,
): Promise<void> => {
  reply.hijack()
  const headers: OutgoingHttpHeaders = { ...SSE_HEADERS }
  for (const [name, value] of Object.entries(reply.getHeaders())) {
    if (value !== undefined) headers[name] = value
  }
  reply.raw.writeHead(HttpStatus.OK, headers)
  request.raw.on('close', onClientClose)
  for await (const event of events) {
    if (reply.raw.destroyed) break
    reply.raw.write(formatSse(event))
  }
  reply.raw.end()
}
