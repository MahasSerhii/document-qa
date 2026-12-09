import { Controller, HttpStatus, Post, Req } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { API_ROUTES } from '../../constants/api.constants'
import { TranscribeResponseSchema } from '../responses/transcribe.response'
import type { TranscribeResponse } from '../responses/transcribe.response'
import type { FastifyRequest } from 'fastify'

import { ApiEndpoint, ApiFileUpload } from '../docs/api-docs'
import { ValidationFailedException } from '../../exceptions'

import { DEFAULT_LANGUAGE, LANGUAGE_FIELD } from '../../constants/voice.constants'
import { VoiceService } from '../../services/voice.service'

@ApiTags('voice')
@Controller(API_ROUTES.voiceTranscribe.slice(1))
export class VoiceController {
  constructor(private readonly service: VoiceService) {}

  @Post()
  @ApiFileUpload('audio')
  @ApiEndpoint({
    summary: 'Transcribe a short audio clip (fallback when browser dictation is unavailable)',
    description:
      'Audio is processed in memory and never stored. Not available with the Ollama provider.',
    response: TranscribeResponseSchema,
    status: HttpStatus.CREATED,
    errors: [HttpStatus.BAD_REQUEST, HttpStatus.BAD_GATEWAY],
  })
  async transcribe(@Req() request: FastifyRequest): Promise<TranscribeResponse> {
    const part = await request.file()
    if (!part)
      throw new ValidationFailedException([{ path: 'audio', message: 'validation.required' }])
    const field = part.fields[LANGUAGE_FIELD]
    const language =
      field && !Array.isArray(field) && 'value' in field ? String(field.value) : DEFAULT_LANGUAGE
    return this.service.transcribe({
      mimetype: part.mimetype,
      language,
      read: () => part.toBuffer(),
    })
  }
}
