import 'reflect-metadata'

import { randomUUID } from 'node:crypto'

import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import multipart from '@fastify/multipart'
import { NestFactory } from '@nestjs/core'
import { FastifyAdapter } from '@nestjs/platform-fastify'
import type { NestFastifyApplication } from '@nestjs/platform-fastify'

import { LOCAL_HOST } from './constants/api.constants'
import { MILLISECONDS_PER_SECOND, SECONDS_PER_MINUTE } from './constants/time.constants'
import { AppModule } from './modules/app.module'
import { setupApiDocs } from './api/docs/swagger.setup'
import { AppExceptionFilter } from './api/filters/app-exception.filter'
import { allowedOrigins } from './utils/origins.util'
import { AppLogger } from './services/app-logger.service'
import { APP_CONFIG } from './config/config'
import { NodeEnvironment } from './config/env.schema'
import type { AppConfig } from './config/env.schema'

const ONE_FILE = 1
const REQUEST_TIMEOUT_MS = SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND
const CORS_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const SELF = "'self'"
const INLINE = "'unsafe-inline'"
const SWAGGER_CSP = {
  directives: {
    defaultSrc: [SELF],
    scriptSrc: [SELF, INLINE],
    styleSrc: [SELF, INLINE],
    imgSrc: [SELF, 'data:'],
  },
}

const bootstrap = async (): Promise<void> => {
  const adapter = new FastifyAdapter({
    genReqId: () => randomUUID(),
    requestTimeout: REQUEST_TIMEOUT_MS,
  })
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    bufferLogs: true,
  })
  const config = app.get<AppConfig>(APP_CONFIG)
  const logger = app.get(AppLogger)

  app.useLogger(logger)
  app.useGlobalFilters(new AppExceptionFilter(logger))
  await app.register(helmet, { contentSecurityPolicy: SWAGGER_CSP })
  await app.register(cors, {
    origin: allowedOrigins(config.WEB_ORIGIN, config.NODE_ENV !== NodeEnvironment.Production),
    methods: CORS_METHODS,
  })
  await app.register(multipart, { limits: { fileSize: config.MAX_FILE_BYTES, files: ONE_FILE } })
  app.enableShutdownHooks()
  setupApiDocs(app)

  await app.listen(config.API_PORT, LOCAL_HOST)
  logger.event('api_started', { port: config.API_PORT, ingestMode: config.INGEST_MODE })
}

bootstrap().catch((error: Error) => {
  process.stderr.write(`${error.message}\n`)
  process.exit(1)
})
