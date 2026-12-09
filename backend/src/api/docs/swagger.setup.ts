import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import type { OpenAPIObject } from '@nestjs/swagger'
import type { NestFastifyApplication } from '@nestjs/platform-fastify'

import { schemaComponents } from './api-docs'

const API_DOCS_PATH = 'api/docs'
const API_TITLE = 'Document Q&A API'
const API_VERSION = '1.0.0'
const API_DESCRIPTION =
  'Upload documents, ask questions and get answers with verbatim citations. Every error uses one body: { error: { code, message, requestId, fields? } }.'

export const buildApiDocument = (app: NestFastifyApplication): OpenAPIObject => {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle(API_TITLE)
      .setDescription(API_DESCRIPTION)
      .setVersion(API_VERSION)
      .build(),
  )
  document.components = {
    ...document.components,
    schemas: { ...document.components?.schemas, ...schemaComponents },
  }
  return document
}

export const setupApiDocs = (app: NestFastifyApplication): void => {
  SwaggerModule.setup(API_DOCS_PATH, app, buildApiDocument(app))
}
