const DEFAULT_CHARSET = 'utf-8'
const CHARSET_IN_HEADER = /charset\s*=\s*["']?([\w-]+)/i
const CHARSET_IN_META = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i
const SNIFF_BYTES = 2048

const labelFor = (body: Buffer, contentType: string): string => {
  const fromHeader = CHARSET_IN_HEADER.exec(contentType)?.[1]
  if (fromHeader) return fromHeader
  const head = body.subarray(0, SNIFF_BYTES).toString('latin1')
  return CHARSET_IN_META.exec(head)?.[1] ?? DEFAULT_CHARSET
}

export const decodeBody = (body: Buffer, contentType: string): string => {
  try {
    return new TextDecoder(labelFor(body, contentType)).decode(body)
  } catch {
    return new TextDecoder(DEFAULT_CHARSET).decode(body)
  }
}
