import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common'
import { ApiHeader, ApiTags } from '@nestjs/swagger'
import { API_ROUTES, SESSION_HEADER } from '../../constants/api.constants'
import { OwnerId } from '../decorators/owner-id.decorator'
import {
  DocumentActiveSchema,
  DocumentDescriptionSchema,
  UrlIngestSchema,
} from '../requests/document.request'
import {
  DocumentDtoSchema,
  DocumentListSchema,
  DocumentPreviewSchema,
} from '../responses/document.response'
import type {
  DocumentActiveInput,
  DocumentDescriptionInput,
  UrlIngestInput,
} from '../requests/document.request'
import type { DocumentDto, DocumentPreview } from '../responses/document.response'
import type { FastifyRequest } from 'fastify'

import { ApiEndpoint, ApiFileUpload } from '../docs/api-docs'
import { FileTooLargeException, ValidationFailedException } from '../../exceptions'
import { ZodValidationPipe } from '../pipes/zod-validation.pipe'
import { APP_CONFIG } from '../../config/config'
import type { AppConfig } from '../../config/env.schema'

import { DocumentsService } from '../../services/documents.service'

const ROUTE_PREFIX = API_ROUTES.documents.replace('/api/', '')
const URL_SEGMENT = 'url'
const CREATE_LIMIT_ERRORS = [HttpStatus.CONFLICT, HttpStatus.SERVICE_UNAVAILABLE]

@ApiTags('documents')
@ApiHeader({
  name: SESSION_HEADER,
  required: true,
  description: 'Random visitor id (UUID) made by the browser; documents belong to it.',
})
@Controller(`api/${ROUTE_PREFIX}`)
export class DocumentsController {
  constructor(
    private readonly service: DocumentsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get()
  @ApiEndpoint({ summary: 'List documents', response: DocumentListSchema })
  list(@OwnerId() ownerId: string): Promise<DocumentDto[]> {
    return this.service.list(ownerId)
  }

  @Post()
  @ApiFileUpload('file')
  @ApiEndpoint({
    summary: 'Upload a document (PDF, DOCX, Excel, Markdown or text)',
    description:
      'Returns at once with status `pending`; ingestion runs in a background queue. Poll the list for the final status.',
    response: DocumentDtoSchema,
    status: HttpStatus.CREATED,
    errors: [
      HttpStatus.BAD_REQUEST,
      HttpStatus.PAYLOAD_TOO_LARGE,
      HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      ...CREATE_LIMIT_ERRORS,
    ],
  })
  async upload(@OwnerId() ownerId: string, @Req() request: FastifyRequest): Promise<DocumentDto> {
    const part = await request.file()
    if (!part)
      throw new ValidationFailedException([{ path: 'file', message: 'validation.required' }])
    const buffer = await part.toBuffer().catch(() => {
      throw new FileTooLargeException(this.config.MAX_FILE_BYTES)
    })
    return this.service.acceptFile(ownerId, part.filename, buffer)
  }

  @Post(URL_SEGMENT)
  @ApiEndpoint({
    summary: 'Ingest a public web page by URL',
    description: 'Private and local addresses are refused, robots.txt is respected.',
    body: UrlIngestSchema,
    response: DocumentDtoSchema,
    status: HttpStatus.CREATED,
    errors: [HttpStatus.BAD_REQUEST, ...CREATE_LIMIT_ERRORS],
  })
  ingestUrl(
    @OwnerId() ownerId: string,
    @Body(new ZodValidationPipe(UrlIngestSchema)) body: UrlIngestInput,
  ): Promise<DocumentDto> {
    return this.service.acceptUrl(ownerId, body.url)
  }

  @Get(':id/preview')
  @ApiEndpoint({
    summary: 'The whole readable text of a document',
    description: 'Used by the preview window; web pages also return their address.',
    response: DocumentPreviewSchema,
    errors: [HttpStatus.NOT_FOUND],
  })
  preview(
    @OwnerId() ownerId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<DocumentPreview> {
    return this.service.preview(ownerId, id)
  }

  @Patch(':id')
  @ApiEndpoint({
    summary: 'Change the description of a document',
    description: 'An empty description clears it. The built-in demo document cannot be changed.',
    body: DocumentDescriptionSchema,
    response: DocumentDtoSchema,
    errors: [HttpStatus.BAD_REQUEST, HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND],
  })
  updateDescription(
    @OwnerId() ownerId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(DocumentDescriptionSchema)) body: DocumentDescriptionInput,
  ): Promise<DocumentDto> {
    return this.service.updateDescription(ownerId, id, body.description)
  }

  @Patch(':id/active')
  @ApiEndpoint({
    summary: 'Switch a document on or off as a source of answers',
    description:
      'A switched-off document stays in the list but is skipped by search. Works for the built-in document too.',
    body: DocumentActiveSchema,
    response: DocumentDtoSchema,
    errors: [HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND],
  })
  setActive(
    @OwnerId() ownerId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(DocumentActiveSchema)) body: DocumentActiveInput,
  ): Promise<DocumentDto> {
    return this.service.setActive(ownerId, id, body.active)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiEndpoint({
    summary: 'Delete a document and its chunks',
    status: HttpStatus.NO_CONTENT,
    errors: [HttpStatus.FORBIDDEN, HttpStatus.NOT_FOUND],
  })
  remove(@OwnerId() ownerId: string, @Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.service.remove(ownerId, id)
  }
}
