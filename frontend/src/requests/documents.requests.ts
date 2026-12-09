import { API_ROUTES } from '@generated/constants/api.constants'
import type {
  DocumentActiveInput,
  DocumentDescriptionInput,
  UrlIngestInput,
} from '@generated/api/requests/document.request'
import type { DocumentDto, DocumentPreview } from '@generated/openapi'
import {
  zDocumentDto,
  zDocumentsControllerListResponse,
  zDocumentPreview,
} from '@generated/openapi/zod.gen'

import { FILE_FIELD } from '@constants/app.constants'

import { get, patch, post, remove } from './http'

const documentPath = (id: string, suffix = ''): string => `${API_ROUTES.documents}/${id}${suffix}`

export const listDocuments = (): Promise<DocumentDto[]> =>
  get(API_ROUTES.documents, zDocumentsControllerListResponse)

export const uploadDocument = (file: File): Promise<DocumentDto> => {
  const body = new FormData()
  body.append(FILE_FIELD, file)
  return post(API_ROUTES.documents, zDocumentDto, body)
}

export const ingestUrl = (input: UrlIngestInput): Promise<DocumentDto> =>
  post(API_ROUTES.documentsUrl, zDocumentDto, input)

export const getDocumentPreview = (id: string, signal?: AbortSignal): Promise<DocumentPreview> =>
  get(documentPath(id, '/preview'), zDocumentPreview, { signal })

export const updateDocumentDescription = (
  id: string,
  description: string,
): Promise<DocumentDto> => {
  const body: DocumentDescriptionInput = { description }
  return patch(documentPath(id), zDocumentDto, body)
}

export const updateDocumentActive = (id: string, active: boolean): Promise<DocumentDto> => {
  const body: DocumentActiveInput = { active }
  return patch(documentPath(id, '/active'), zDocumentDto, body)
}

export const deleteDocument = (id: string): Promise<void> => remove(documentPath(id))
