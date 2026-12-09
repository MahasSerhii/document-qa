import { Agent } from 'undici'

import { assertPublicUrl, guardedLookup } from './safe-fetch'

const agent = new Agent({ connect: { lookup: guardedLookup } })

const urlOf = (input: Parameters<typeof fetch>[0]): URL =>
  new URL(input instanceof Request ? input.url : input.toString())

export const guardedFetch: typeof fetch = async (input, init) => {
  assertPublicUrl(urlOf(input))
  return await fetch(input, { ...init, redirect: 'error', dispatcher: agent } as RequestInit)
}
