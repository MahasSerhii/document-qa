export interface LineRange {
  start: number
  end: number
}

const WHITESPACE = /\s/
const LONG_PREFIX = 80
const MEDIUM_PREFIX = 40
const SHORT_PREFIX = 20
const PREFIX_LENGTHS = [Infinity, LONG_PREFIX, MEDIUM_PREFIX, SHORT_PREFIX]

interface Normalised {
  text: string
  origin: number[]
}

const normalise = (source: string): Normalised => {
  let text = ''
  const origin: number[] = []
  let pendingSpace = false
  for (let index = 0; index < source.length; index += 1) {
    const char = source.charAt(index)
    if (WHITESPACE.test(char)) {
      pendingSpace = text.length > 0
      continue
    }
    if (pendingSpace) {
      text += ' '
      origin.push(index)
      pendingSpace = false
    }
    for (const lower of char.toLowerCase()) {
      text += lower
      origin.push(index)
    }
  }
  return { text, origin }
}

const lineAt = (content: string, offset: number): number => {
  let line = 1
  for (let index = 0; index < offset; index += 1) if (content.charAt(index) === '\n') line += 1
  return line
}

export const locateQuote = (content: string, quote: string): LineRange | null => {
  const haystack = normalise(content)
  const needle = normalise(quote).text
  if (needle.length === 0) return null
  for (const length of PREFIX_LENGTHS) {
    const part = needle.slice(0, length)
    const at = haystack.text.indexOf(part)
    if (at < 0) continue
    const last = Math.min(at + needle.length, haystack.text.length) - 1
    const startOffset = haystack.origin[at] ?? 0
    const endOffset = haystack.origin[last] ?? startOffset
    return { start: lineAt(content, startOffset), end: lineAt(content, endOffset) }
  }
  return null
}
