import { SupportedMimeType } from '../constants/enums.constants'
import { z } from 'zod'

import { IngestionFailedException } from '../exceptions'
import type { ParsedPage } from '../models/documents.models'

const ResultSchema = z.object({
  pages: z.array(z.object({ page: z.number().int(), text: z.string() })),
})

export const REMOTE_EXTENSIONS: Partial<Record<SupportedMimeType, string>> = {
  [SupportedMimeType.Pdf]: 'pdf',
  [SupportedMimeType.Png]: 'png',
  [SupportedMimeType.Jpeg]: 'jpg',
  [SupportedMimeType.Webp]: 'webp',
}

export const parseWithService = async (
  baseUrl: string,
  extension: string,
  buffer: Buffer,
  timeoutMs: number,
): Promise<ParsedPage[]> => {
  const body = new FormData()
  body.append('file', new Blob([new Uint8Array(buffer)]), `file.${extension}`)
  const response = await fetch(`${baseUrl}/parse`, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(timeoutMs),
  }).catch(() => {
    throw new IngestionFailedException('The document parser is not reachable')
  })
  if (!response.ok)
    throw new IngestionFailedException('The document parser could not read this file')
  return ResultSchema.parse(await response.json()).pages
}
