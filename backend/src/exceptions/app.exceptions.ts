import { HttpException, HttpStatus } from '@nestjs/common'
import { ErrorCode } from '../constants/api.enums'
import type { FieldError } from '../api/responses/error.response'

export class AppException extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    status: HttpStatus,
    readonly fields?: FieldError[],
  ) {
    super(message, status)
  }
}

export class ValidationFailedException extends AppException {
  constructor(fields: FieldError[]) {
    super(ErrorCode.ValidationFailed, 'Request validation failed', HttpStatus.BAD_REQUEST, fields)
  }
}

export class DocumentNotFoundException extends AppException {
  constructor(id: string) {
    super(ErrorCode.DocumentNotFound, `Document ${id} was not found`, HttpStatus.NOT_FOUND)
  }
}

export class DocumentProtectedException extends AppException {
  constructor() {
    super(
      ErrorCode.DocumentProtected,
      'The built-in demo document cannot be changed or deleted',
      HttpStatus.FORBIDDEN,
    )
  }
}

export class QueryNotFoundException extends AppException {
  constructor(id: string) {
    super(ErrorCode.QueryNotFound, `Query ${id} was not found`, HttpStatus.NOT_FOUND)
  }
}

export class UnsupportedFileTypeException extends AppException {
  constructor(name: string) {
    super(
      ErrorCode.UnsupportedFileType,
      `File ${name} is not a supported type`,
      HttpStatus.UNSUPPORTED_MEDIA_TYPE,
    )
  }
}

export class FileTooLargeException extends AppException {
  constructor(maxBytes: number) {
    super(ErrorCode.FileTooLarge, `File exceeds ${maxBytes} bytes`, HttpStatus.PAYLOAD_TOO_LARGE)
  }
}

export class TooManyDocumentsException extends AppException {
  constructor(max: number) {
    super(ErrorCode.TooManyDocuments, `Limit of ${max} documents reached`, HttpStatus.CONFLICT)
  }
}

export class CapacityReachedException extends AppException {
  constructor() {
    super(
      ErrorCode.CapacityReached,
      'The demo storage is full, try again later',
      HttpStatus.SERVICE_UNAVAILABLE,
    )
  }
}

export class IngestionFailedException extends AppException {
  constructor(reason: string) {
    super(ErrorCode.IngestionFailed, reason, HttpStatus.UNPROCESSABLE_ENTITY)
  }
}

export class UrlBlockedException extends AppException {
  constructor(reason: string) {
    super(ErrorCode.UrlBlocked, reason, HttpStatus.FORBIDDEN)
  }
}

export class UrlFetchFailedException extends AppException {
  constructor(reason: string) {
    super(ErrorCode.UrlFetchFailed, reason, HttpStatus.BAD_GATEWAY)
  }
}

export class BudgetExceededException extends AppException {
  constructor() {
    super(ErrorCode.BudgetExceeded, 'Monthly budget is used up', HttpStatus.SERVICE_UNAVAILABLE)
  }
}

export class LlmDisabledException extends AppException {
  constructor() {
    super(ErrorCode.LlmDisabled, 'LLM calls are switched off', HttpStatus.SERVICE_UNAVAILABLE)
  }
}

export class LlmFailedException extends AppException {
  constructor(reason: string) {
    super(ErrorCode.LlmFailed, reason, HttpStatus.BAD_GATEWAY)
  }
}

export class AudioInvalidException extends AppException {
  constructor(reason: string) {
    super(ErrorCode.AudioInvalid, reason, HttpStatus.BAD_REQUEST)
  }
}
