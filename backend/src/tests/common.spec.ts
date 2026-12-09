import { ErrorCode } from '../constants/api.enums'
import type { ArgumentsHost } from '@nestjs/common'
import { HttpStatus } from '@nestjs/common'
import { z } from 'zod'

import { AppExceptionFilter } from '../api/filters/app-exception.filter'
import { DocumentNotFoundException, ValidationFailedException } from '../exceptions'
import { ZodValidationPipe } from '../api/pipes/zod-validation.pipe'
import type { AppLogger } from '../services/app-logger.service'

const logger = { error: vi.fn() } as unknown as AppLogger

const hostFor = (reply: { status: ReturnType<typeof vi.fn>; send: ReturnType<typeof vi.fn> }) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ id: 'req-1', method: 'GET', url: '/x' }),
      getResponse: () => reply,
    }),
  }) as unknown as ArgumentsHost

const makeReply = () => {
  const reply = { status: vi.fn(), send: vi.fn() }
  reply.status.mockReturnValue(reply)
  return reply
}

describe('AppExceptionFilter', () => {
  it('maps typed exceptions to the shared error body', () => {
    const reply = makeReply()
    new AppExceptionFilter(logger).catch(new DocumentNotFoundException('abc'), hostFor(reply))
    expect(reply.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND)
    expect(reply.send).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.DocumentNotFound,
        message: 'Document abc was not found',
        requestId: 'req-1',
      },
    })
  })

  it('never leaks internals of unexpected errors', () => {
    const reply = makeReply()
    new AppExceptionFilter(logger).catch(new Error('secret stack detail'), hostFor(reply))
    expect(reply.status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR)
    const body = reply.send.mock.calls[0]?.[0]
    expect(JSON.stringify(body)).not.toContain('secret')
    expect(body.error.code).toBe(ErrorCode.Internal)
  })
})

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(z.object({ name: z.string().min(2) }))

  it('returns parsed data', () => {
    expect(pipe.transform({ name: 'Ada' })).toEqual({ name: 'Ada' })
  })

  it('throws field-level errors', () => {
    expect(() => pipe.transform({ name: 'A' })).toThrow(ValidationFailedException)
    try {
      pipe.transform({ name: 'A' })
    } catch (error) {
      expect((error as ValidationFailedException).fields?.[0]?.path).toBe('name')
    }
  })
})
