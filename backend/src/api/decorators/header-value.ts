import type { FastifyRequest } from 'fastify'

export const headerValue = (request: FastifyRequest, name: string): string | undefined => {
  const value = request.headers[name]
  return Array.isArray(value) ? value[0] : value
}
