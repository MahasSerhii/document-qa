import 'reflect-metadata'

import { NestFactory } from '@nestjs/core'
import type { INestApplicationContext } from '@nestjs/common'

import { AppModule } from '../modules/app.module'

const createScriptContext = (): Promise<INestApplicationContext> =>
  NestFactory.createApplicationContext(AppModule, { logger: false })

export const runScript = (main: (app: INestApplicationContext) => Promise<void>): void => {
  createScriptContext()
    .then(async (app) => {
      try {
        await main(app)
      } finally {
        await app.close()
      }
    })
    .catch((error: Error) => {
      process.stderr.write(`${error.message}\n`)
      process.exit(1)
    })
}
