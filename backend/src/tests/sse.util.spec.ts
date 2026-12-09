import type { StreamEvent } from '../api/responses/chat.response'
import { StreamEventType } from '../constants/api.enums'
import type { FastifyReply, FastifyRequest } from 'fastify'

import { pipeEvents } from '../utils/sse.util'

const setup = (destroyedAfter = Infinity) => {
  const written: string[] = []
  let closeHandler: () => void = () => undefined
  const raw = {
    destroyed: false,
    writeHead: vi.fn(),
    write: vi.fn((chunk: string) => {
      written.push(chunk)
      if (written.length >= destroyedAfter) raw.destroyed = true
    }),
    end: vi.fn(),
  }
  const reply = { hijack: vi.fn(), getHeaders: () => ({ 'x-request-id': 'abc' }), raw }
  const request = {
    raw: {
      on: (_name: string, handler: () => void) => {
        closeHandler = handler
      },
    },
  }
  return {
    raw,
    reply: reply as unknown as FastifyReply,
    request: request as unknown as FastifyRequest,
    written,
    close: () => closeHandler(),
  }
}

async function* events(count: number): AsyncGenerator<StreamEvent> {
  for (let index = 0; index < count; index += 1)
    yield { type: StreamEventType.Delta, text: `t${index}` } as StreamEvent
}

describe('pipeEvents', () => {
  it('hijacks the reply, writes every event as an SSE frame and ends the stream', async () => {
    const { reply, request, raw, written } = setup()
    await pipeEvents(request, reply, events(2), () => undefined)
    expect(reply.hijack).toHaveBeenCalled()
    expect(raw.writeHead).toHaveBeenCalledWith(
      200,
      expect.objectContaining({ 'Content-Type': 'text/event-stream', 'x-request-id': 'abc' }),
    )
    expect(written).toHaveLength(2)
    expect(written[0]).toMatch(/^data: \{.*\}\n\n$/)
    expect(raw.end).toHaveBeenCalled()
  })

  it('stops writing once the client connection is gone', async () => {
    const { reply, request, raw } = setup(1)
    await pipeEvents(request, reply, events(5), () => undefined)
    expect(raw.write).toHaveBeenCalledTimes(1)
    expect(raw.end).toHaveBeenCalled()
  })

  it('tells the caller when the client closes', async () => {
    const { reply, request, close } = setup()
    const onClose = vi.fn()
    await pipeEvents(request, reply, events(0), onClose)
    close()
    expect(onClose).toHaveBeenCalled()
  })
})
