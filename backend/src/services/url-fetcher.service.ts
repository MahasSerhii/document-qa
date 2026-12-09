import { Inject, Injectable } from '@nestjs/common'

import {
  IngestionFailedException,
  UrlBlockedException,
  UrlFetchFailedException,
} from '../exceptions'
import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { decodeBody } from '../utils/charset.util'
import { extractMainText } from '../utils/html-text'
import type { ExtractedHtml } from '../utils/html-text'

import { isAllowedByRobots } from '../utils/robots.util'
import { isSuccessStatus, safeGet } from '../utils/safe-fetch'
import type { SafeFetchOptions } from '../utils/safe-fetch'

const USER_AGENT = 'DocumentQaBot/1.0 (portfolio demo; respects robots.txt)'
const ROBOTS_AGENT = 'documentqabot'
const ROBOTS_PATH = '/robots.txt'
const MIN_TEXT_LENGTH = 50
const TEXT_CONTENT_TYPES = ['text/html', 'text/plain', 'application/xhtml+xml']

@Injectable()
export class UrlFetcherService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async fetchPage(rawUrl: string): Promise<ExtractedHtml> {
    const url = new URL(rawUrl)
    const options = this.options()
    await this.assertRobotsAllow(url, options)

    const response = await safeGet(url, options)
    if (!isSuccessStatus(response.status))
      throw new UrlFetchFailedException(`Server answered ${response.status}`)
    if (!TEXT_CONTENT_TYPES.some((type) => response.contentType.includes(type))) {
      throw new UrlFetchFailedException('Only HTML and plain text pages can be ingested')
    }
    const body = decodeBody(response.body, response.contentType)
    const extracted = response.contentType.includes('text/plain')
      ? { title: '', text: body.trim() }
      : extractMainText(body)
    if (extracted.text.length < MIN_TEXT_LENGTH)
      throw new IngestionFailedException('The page has no extractable text')
    return { title: extracted.title || url.hostname, text: extracted.text }
  }

  private async assertRobotsAllow(url: URL, options: SafeFetchOptions): Promise<void> {
    const robotsUrl = new URL(ROBOTS_PATH, url.origin)
    const response = await safeGet(robotsUrl, options)
    if (!isSuccessStatus(response.status)) return
    const path = `${url.pathname}${url.search}`
    if (!isAllowedByRobots(response.body.toString('utf8'), ROBOTS_AGENT, path)) {
      throw new UrlBlockedException('robots.txt does not allow this page to be fetched')
    }
  }

  private options(): SafeFetchOptions {
    return {
      timeoutMs: this.config.URL_TIMEOUT_MS,
      maxBytes: this.config.URL_MAX_BYTES,
      maxRedirects: this.config.URL_MAX_REDIRECTS,
      userAgent: USER_AGENT,
    }
  }
}
