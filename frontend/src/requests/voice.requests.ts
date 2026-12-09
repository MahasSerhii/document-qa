import { API_ROUTES } from '@generated/constants/api.constants'
import type { Locale } from '@generated/constants/api.enums'
import { zTranscribeResponse } from '@generated/openapi/zod.gen'

import { AUDIO_FIELD, LANGUAGE_FIELD } from '@constants/app.constants'

import { post } from './http'

const AUDIO_FILE_NAME = 'dictation.webm'

export const transcribeAudio = async (audio: Blob, language: Locale): Promise<string> => {
  const body = new FormData()
  body.append(LANGUAGE_FIELD, language)
  body.append(AUDIO_FIELD, audio, AUDIO_FILE_NAME)
  const result = await post(API_ROUTES.voiceTranscribe, zTranscribeResponse, body)
  return result.text
}
