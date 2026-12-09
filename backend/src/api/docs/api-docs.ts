import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse } from '@nestjs/swagger'
import type { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface'
import { ErrorBodySchema } from '../responses/error.response'
import { z } from 'zod'

const OPENAPI_TARGET = 'openapi-3.0'
const MULTIPART = 'multipart/form-data'
const SSE_CONTENT_TYPE = 'text/event-stream'

type SchemaIo = 'input' | 'output'

const DEFINITIONS_REF = '#/definitions/'
const COMPONENTS_REF = '#/components/schemas/'

export const schemaComponents: Record<string, SchemaObject> = {}

const withComponentRefs = <Value>(value: Value): Value =>
  JSON.parse(JSON.stringify(value).replaceAll(DEFINITIONS_REF, COMPONENTS_REF)) as Value

const toSchemaObject = (schema: z.ZodType, io: SchemaIo): SchemaObject => {
  const { definitions, ...root } = z.toJSONSchema(schema, {
    target: OPENAPI_TARGET,
    io,
    unrepresentable: 'any',
  })
  Object.assign(schemaComponents, withComponentRefs(definitions ?? {}))
  return withComponentRefs(root) as SchemaObject
}

export const toOpenApiSchema = (schema: z.ZodType): SchemaObject => toSchemaObject(schema, 'input')
const toOutputSchema = (schema: z.ZodType): SchemaObject => toSchemaObject(schema, 'output')

interface EndpointDoc {
  summary: string
  description?: string
  body?: z.ZodType
  response?: z.ZodType
  status?: HttpStatus
  errors?: HttpStatus[]
}

const ERROR_DESCRIPTIONS: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: 'Validation failed',
  [HttpStatus.NOT_FOUND]: 'Not found',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'File too large',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'Unsupported file type',
  [HttpStatus.CONFLICT]: 'Your document limit is reached',
  [HttpStatus.BAD_GATEWAY]: 'The LLM provider failed',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'Storage full, LLM switched off or monthly budget reached',
}

export const ApiEndpoint = ({
  summary,
  description,
  body,
  response,
  status = HttpStatus.OK,
  errors = [],
}: EndpointDoc): MethodDecorator =>
  applyDecorators(
    ApiOperation({ summary, description }),
    ...(body ? [ApiBody({ schema: toOpenApiSchema(body) })] : []),
    ApiResponse({
      status,
      description: 'Success',
      ...(response ? { schema: toOutputSchema(response) } : {}),
    }),
    ...errors.map((code) =>
      ApiResponse({
        status: code,
        description: ERROR_DESCRIPTIONS[code] ?? 'Error',
        schema: toOutputSchema(ErrorBodySchema),
      }),
    ),
  )

export const ApiFileUpload = (field: string): MethodDecorator =>
  applyDecorators(
    ApiConsumes(MULTIPART),
    ApiBody({
      schema: {
        type: 'object',
        required: [field],
        properties: { [field]: { type: 'string', format: 'binary' } },
      },
    }),
  )

export const ApiEventStream = (event: z.ZodType): MethodDecorator =>
  applyDecorators(
    ApiResponse({
      status: HttpStatus.OK,
      description: 'Server-sent events, one JSON object per `data:` line',
      content: { [SSE_CONTENT_TYPE]: { schema: toOutputSchema(event) } },
    }),
  )
