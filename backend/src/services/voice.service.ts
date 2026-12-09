import { Inject, Injectable } from '@nestjs/common'
import { TranscribeRequestSchema } from '../api/requests/transcribe.request'
import type { TranscribeResponse } from '../api/responses/transcribe.response'

import { AudioInvalidException, ValidationFailedException } from '../exceptions'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { LlmService } from './llm.service'

import { AUDIO_MIME_PREFIX, LANGUAGE_FIELD } from '../constants/voice.constants'
import type { AudioUpload } from '../api/requests/audio-upload.request'

@Injectable()
export class VoiceService {
  constructor(
    private readonly llm: LlmService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async transcribe(upload: AudioUpload): Promise<TranscribeResponse> {
    if (!upload.mimetype.startsWith(AUDIO_MIME_PREFIX))
      throw new AudioInvalidException('Only audio files are accepted')
    const parsed = TranscribeRequestSchema.safeParse({ language: upload.language })
    if (!parsed.success)
      throw new ValidationFailedException([
        { path: LANGUAGE_FIELD, message: 'validation.required' },
      ])
    const audio = await upload.read().catch(() => {
      throw new AudioInvalidException('Audio is too large')
    })
    if (audio.length === 0 || audio.length > this.config.AUDIO_MAX_BYTES)
      throw new AudioInvalidException('Audio is empty or too large')
    const text = await this.llm.transcribe({
      audio: new Uint8Array(audio),
      language: parsed.data.language,
    })
    return { text }
  }
}
