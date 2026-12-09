import type { StreamEvent } from '@generated/openapi'
import { zStreamEvent } from '@generated/openapi/zod.gen'

const EVENT_SEPARATOR = '\n\n'
const DATA_PREFIX = 'data: '

export interface ParsedChunk {
  events: StreamEvent[]
  rest: string
}

export const parseSseBuffer = (buffer: string): ParsedChunk => {
  const frames = buffer.split(EVENT_SEPARATOR)
  const rest = frames.pop() ?? ''
  const events = frames.flatMap((frame) => {
    const data = frame.startsWith(DATA_PREFIX) ? frame.slice(DATA_PREFIX.length) : null
    if (data === null) return []
    try {
      const parsed = zStreamEvent.safeParse(JSON.parse(data))
      return parsed.success ? [parsed.data] : []
    } catch {
      return []
    }
  })
  return { events, rest }
}
