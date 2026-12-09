import type { Citation } from '@generated/openapi'

import { CITATION_MARKER, CITATION_PATTERN } from '@constants/app.constants'

export type AnswerSegment = { kind: 'text'; text: string } | { kind: 'citation'; index: number }

export const segmentAnswer = (answer: string, citations: Citation[]): AnswerSegment[] => {
  const known = new Set(citations.map((citation) => citation.index))
  return answer
    .split(CITATION_PATTERN)
    .filter(Boolean)
    .map((part): AnswerSegment => {
      const index = Number(CITATION_MARKER.exec(part)?.[1])
      return known.has(index) ? { kind: 'citation', index } : { kind: 'text', text: part }
    })
}
