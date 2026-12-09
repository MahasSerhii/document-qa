import { createParamDecorator } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import type { FastifyRequest } from 'fastify'
import { z } from 'zod'

import { SESSION_HEADER } from '../../constants/api.constants'
import { ValidationFailedException } from '../../exceptions'

const OwnerIdSchema = z.uuid()

export const readOwnerId = (request: FastifyRequest): string | undefined => {
  const value = request.headers[SESSION_HEADER]
  const parsed = OwnerIdSchema.safeParse(Array.isArray(value) ? value[0] : value)
  return parsed.success ? parsed.data : undefined
}

export const OwnerId = createParamDecorator((_data: undefined, context: ExecutionContext) => {
  const ownerId = readOwnerId(context.switchToHttp().getRequest<FastifyRequest>())
  if (!ownerId)
    throw new ValidationFailedException([{ path: SESSION_HEADER, message: 'validation.required' }])
  return ownerId
})
