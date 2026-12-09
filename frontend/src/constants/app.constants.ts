import { DocumentStatus, Locale, RetrievalMode } from '@generated/constants/api.enums'
import type { MessageKey } from '@locales'
import type { DocumentDto } from '@generated/openapi'
import { BadgeVariant } from '@design-system'

import { MILLISECONDS_PER_SECOND, SECONDS_PER_MINUTE } from './time.constants'

const DEFAULT_API_URL = 'http://127.0.0.1:4000'
export const API_URL = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL
export const LOCALE_STORAGE_KEY = 'document-qa.locale'
export const FEEDBACK_EMAIL = 'magas.sergio@gmail.com'
export const FEEDBACK_STORAGE_KEY = 'document-qa.feedback'
export const FEEDBACK_RETRY_MS = 30_000
export const SESSION_STORAGE_KEY = 'document-qa.session-id'
export const WELCOME_SEEN_KEY = 'document-qa.welcome-seen'
export const LEGACY_WELCOME_KEY = 'document-qa.welcome-dismissed'
export const URL_BADGE_LABEL = 'URL'
export const FILE_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.docx,.xls,.xlsx,.md,.markdown,.txt'
export const AUDIO_FIELD = 'audio'
export const FILE_FIELD = 'file'
export const LANGUAGE_FIELD = 'language'
export const CITATION_PATTERN = /(\[\d+\])/g
export const CITATION_MARKER = /^\[(\d+)\]$/

export const SPEECH_LANGUAGES: Record<Locale, string> = {
  [Locale.En]: 'en-US',
  [Locale.Uk]: 'uk-UA',
  [Locale.Cs]: 'cs-CZ',
  [Locale.De]: 'de-DE',
}

export const LOCALE_LABELS: Record<Locale, string> = {
  [Locale.En]: 'EN',
  [Locale.Uk]: 'UA',
  [Locale.Cs]: 'CS',
  [Locale.De]: 'DE',
}

export const LOCALE_NAMES: Record<Locale, string> = {
  [Locale.En]: 'English',
  [Locale.Uk]: 'Українська',
  [Locale.Cs]: 'Čeština',
  [Locale.De]: 'Deutsch',
}

export const STATUS_BADGES: Record<DocumentStatus, { variant: BadgeVariant; label: MessageKey }> = {
  [DocumentStatus.Pending]: { variant: BadgeVariant.Neutral, label: 'status.pending' },
  [DocumentStatus.Processing]: { variant: BadgeVariant.Info, label: 'status.processing' },
  [DocumentStatus.Ready]: { variant: BadgeVariant.Success, label: 'status.ready' },
  [DocumentStatus.Failed]: { variant: BadgeVariant.Danger, label: 'status.failed' },
}

export const MODE_LABELS: Record<RetrievalMode, MessageKey> = {
  [RetrievalMode.Keyword]: 'chat.mode.keyword',
  [RetrievalMode.Vector]: 'chat.mode.vector',
  [RetrievalMode.Hybrid]: 'chat.mode.hybrid',
}

export const IN_PROGRESS_STATUSES: DocumentDto['status'][] = [
  DocumentStatus.Pending,
  DocumentStatus.Processing,
]

export const AUTHOR_NAME = 'Serhii Mahas'
export const AUTHOR_SITE_URL = 'https://serhiimahas.com/'
export const BOOK_MEETING_URL = 'https://serhiimahas.com/?open=book'
export const AUTHOR_SITE_LABEL = 'serhiimahas.com'
export const COPYRIGHT_YEAR = 2026

export const DOCUMENT_POLL_INTERVAL_MS = 2000
export const FEEDBACK_COMMENT_MAX_LENGTH = 1000
export const FEEDBACK_MAX_RATING = 5
const FEEDBACK_INTERVAL_MINUTES = 10
export const FEEDBACK_INTERVAL_MS =
  FEEDBACK_INTERVAL_MINUTES * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND
