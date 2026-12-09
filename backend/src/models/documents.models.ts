import type { SupportedMimeType } from '../constants/enums.constants'

export interface ParsedPage {
  page: number | null
  text: string
}

export interface TextChunk {
  content: string
  page: number | null
  position: number
}

export interface ChunkOptions {
  size: number
  overlap: number
}

export enum IngestJobKind {
  File = 'file',
  Url = 'url',
}

interface FileIngestJob {
  kind: IngestJobKind.File
  documentId: string
  path: string
  mimeType: SupportedMimeType
}

interface UrlIngestJob {
  kind: IngestJobKind.Url
  documentId: string
  url: string
}

export type IngestJob = FileIngestJob | UrlIngestJob
