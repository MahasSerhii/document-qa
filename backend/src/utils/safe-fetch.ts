import { lookup as dnsLookup } from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { isIP } from 'node:net'
import type { LookupFunction } from 'node:net'

import { HttpStatus } from '@nestjs/common'

import { UrlBlockedException, UrlFetchFailedException } from '../exceptions'

import { isPrivateAddress } from './ssrf.util'

const ALLOWED_PORTS = new Set(['', '80', '443'])
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:'])
const REDIRECT_STATUSES = new Set<number>([
  HttpStatus.MOVED_PERMANENTLY,
  HttpStatus.FOUND,
  HttpStatus.SEE_OTHER,
  HttpStatus.TEMPORARY_REDIRECT,
  HttpStatus.PERMANENT_REDIRECT,
])
const STATUS_OK_MIN = 200
const STATUS_OK_MAX = 299
const HOST_BRACKETS = /^\[|\]$/g
const TOTAL_TIMEOUT_FACTOR = 3

export interface SafeFetchOptions {
  timeoutMs: number
  maxBytes: number
  maxRedirects: number
  userAgent: string
}

export interface SafeResponse {
  status: number
  contentType: string
  body: Buffer
  finalUrl: URL
}

interface RawResponse {
  status: number
  contentType: string
  location: string | null
  body: Buffer
}

export const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, '', 0)
    if (addresses.some(({ address }) => isPrivateAddress(address))) {
      return callback(new UrlBlockedException('URL resolves to a private address'), '', 0)
    }
    if (options.all) return callback(null, addresses)
    const [first] = addresses
    return first
      ? callback(null, first.address, first.family)
      : callback(new UrlBlockedException('No address'), '', 0)
  })
}

export const assertPublicUrl = (url: URL): void => {
  if (!ALLOWED_PROTOCOLS.has(url.protocol))
    throw new UrlBlockedException('Only http and https URLs are allowed')
  if (!ALLOWED_PORTS.has(url.port))
    throw new UrlBlockedException('Only ports 80 and 443 are allowed')
  if (url.username || url.password)
    throw new UrlBlockedException('Credentials in URLs are not allowed')
  const host = url.hostname.replace(HOST_BRACKETS, '')
  if (isIP(host) && isPrivateAddress(host))
    throw new UrlBlockedException('Private addresses are not allowed')
}

const requestOnce = (
  url: URL,
  options: SafeFetchOptions,
  deadlineAt: number,
): Promise<RawResponse> =>
  new Promise((resolve, reject) => {
    const timeLeft = deadlineAt - Date.now()
    if (timeLeft <= 0) return reject(new UrlFetchFailedException('Request took too long'))
    const client = url.protocol === 'https:' ? https : http
    const request = client.request(
      url,
      {
        method: 'GET',
        lookup: guardedLookup,
        timeout: options.timeoutMs,
        headers: {
          'user-agent': options.userAgent,
          accept: 'text/html,text/plain;q=0.9',
          'accept-encoding': 'identity',
        },
      },
      (response) => {
        const status = response.statusCode ?? 0
        const contentType = String(response.headers['content-type'] ?? '')
        const location = response.headers.location ?? null
        if (REDIRECT_STATUSES.has(status)) {
          response.resume()
          return resolve({ status, contentType, location, body: Buffer.alloc(0) })
        }
        const chunks: Buffer[] = []
        let received = 0
        response.on('data', (chunk: Buffer) => {
          received += chunk.length
          if (received > options.maxBytes) {
            request.destroy(new UrlFetchFailedException('Page is too large'))
            return
          }
          chunks.push(chunk)
        })
        response.on('end', () =>
          resolve({ status, contentType, location, body: Buffer.concat(chunks) }),
        )
        response.on('error', reject)
      },
    )
    const deadline = setTimeout(
      () => request.destroy(new UrlFetchFailedException('Request took too long')),
      timeLeft,
    )
    request.on('close', () => clearTimeout(deadline))
    request.on('timeout', () => request.destroy(new UrlFetchFailedException('Request timed out')))
    request.on('error', (error) =>
      reject(
        error instanceof UrlBlockedException || error instanceof UrlFetchFailedException
          ? error
          : new UrlFetchFailedException(error.message),
      ),
    )
    request.end()
  })

export const safeGet = async (start: URL, options: SafeFetchOptions): Promise<SafeResponse> => {
  let current = start
  const deadlineAt = Date.now() + options.timeoutMs * TOTAL_TIMEOUT_FACTOR
  for (let hop = 0; hop <= options.maxRedirects; hop += 1) {
    assertPublicUrl(current)
    const response = await requestOnce(current, options, deadlineAt)
    if (REDIRECT_STATUSES.has(response.status) && response.location) {
      current = new URL(response.location, current)
      continue
    }
    return {
      status: response.status,
      contentType: response.contentType,
      body: response.body,
      finalUrl: current,
    }
  }
  throw new UrlFetchFailedException('Too many redirects')
}

export const isSuccessStatus = (status: number): boolean =>
  status >= STATUS_OK_MIN && status <= STATUS_OK_MAX
