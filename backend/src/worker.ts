import 'reflect-metadata'

import { NestFactory } from '@nestjs/core'

import { AppModule } from './modules/app.module'
import { AppLogger } from './services/app-logger.service'
import { PROCESS_ROLE_ENV, WORKER_ROLE } from './utils/process-role'

const bootstrap = async (): Promise<void> => {
  process.env[PROCESS_ROLE_ENV] = WORKER_ROLE
  const context = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true })
  context.useLogger(context.get(AppLogger))
  context.enableShutdownHooks()
  context.get(AppLogger).log('Ingestion worker started')
}

bootstrap().catch((error: Error) => {
  process.stderr.write(`${error.message}\n`)
  process.exit(1)
})
