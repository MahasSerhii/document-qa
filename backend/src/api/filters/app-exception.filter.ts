import { Catch, HttpException, HttpStatus } from '@nestjs/common'
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common'
import { ErrorCode } from '../../constants/api.enums'
import type { ErrorBody } from '../responses/error.response'
import type { FastifyReply, FastifyRequest } from 'fastify'

import { AppLogger } from '../../services/app-logger.service'
import { AppException } from '../../exceptions'

const STATUS_TO_CODE = new Map<number, ErrorCode>([
  [HttpStatus.PAYLOAD_TOO_LARGE, ErrorCode.FileTooLarge],
])

const CLIENT_ERROR_MIN = 400
const CLIENT_ERROR_MAX = 499

const clientErrorStatus = (exception: Error): number | null => {
  const status = Reflect.get(exception, 'statusCode')
  return typeof status === 'number' && status >= CLIENT_ERROR_MIN && status <= CLIENT_ERROR_MAX
    ? status
    : null
}

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLogger) {}

  catch(exception: Error, host: ArgumentsHost): void {
    const context = host.switchToHttp()
    const request = context.getRequest<FastifyRequest>()
    const reply = context.getResponse<FastifyReply>()
    const { status, body } = this.toResponse(exception, request.id)

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url} failed: ${exception.message}`,
        exception.stack,
      )
    }
    void reply.status(status).send(body)
  }

  private toResponse(exception: Error, requestId: string): { status: number; body: ErrorBody } {
    if (exception instanceof AppException) {
      const { code, fields } = exception
      return {
        status: exception.getStatus(),
        body: this.body(code, exception.message, requestId, fields),
      }
    }
    const clientStatus = clientErrorStatus(exception)
    if (clientStatus) {
      return {
        status: clientStatus,
        body: this.body(
          STATUS_TO_CODE.get(clientStatus) ?? ErrorCode.ValidationFailed,
          exception.message,
          requestId,
        ),
      }
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus()
      const code = STATUS_TO_CODE.get(status) ?? ErrorCode.Internal
      return { status, body: this.body(code, exception.message, requestId) }
    }
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: this.body(ErrorCode.Internal, 'Internal server error', requestId),
    }
  }

  private body(
    code: ErrorCode,
    message: string,
    requestId: string,
    fields?: ErrorBody['error']['fields'],
  ): ErrorBody {
    return { error: { code, message, requestId, ...(fields ? { fields } : {}) } }
  }
}
