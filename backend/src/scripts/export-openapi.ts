import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { NestFactory } from '@nestjs/core'
import { FastifyAdapter } from '@nestjs/platform-fastify'
import type { NestFastifyApplication } from '@nestjs/platform-fastify'

import { buildApiDocument } from '../api/docs/swagger.setup'
import { AppModule } from '../modules/app.module'

const OUTPUT_PATH = join(__dirname, '..', '..', 'openapi.json')
const JSON_INDENT = 2

const exportOpenApi = async (): Promise<void> => {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
    preview: true,
    abortOnError: false,
    logger: false,
  })
  writeFileSync(OUTPUT_PATH, JSON.stringify(buildApiDocument(app), null, JSON_INDENT))
  await app.close()
}

exportOpenApi().catch((error: Error) => {
  process.stderr.write(`${error.message}\n`)
  process.exit(1)
})
