'use client'

import { useEffect, useMemo, useRef } from 'react'

import { cn } from '@design-system'

import {
  gutterWidthClass,
  PREVIEW_BOX,
  PREVIEW_GUTTER,
  PREVIEW_LINES,
  PREVIEW_ROW,
  PREVIEW_ROW_MARKED,
  PREVIEW_TEXT,
} from '@design-system/styles/preview.styles'
import type { LineRange } from '@utils/locate-quote'

export type SourceTextProps = {
  content: string
  highlight: LineRange | null
}

enum MarkPosition {
  First = 'first',
  Rest = 'rest',
}

const markPositionOf = (line: number, range: LineRange | null): MarkPosition | undefined => {
  if (!isMarked(line, range)) return undefined
  return line === range?.start ? MarkPosition.First : MarkPosition.Rest
}

const isMarked = (line: number, range: LineRange | null): boolean =>
  range !== null && line >= range.start && line <= range.end

export const SourceText = ({ content, highlight }: SourceTextProps) => {
  const lines = useMemo(() => content.split('\n'), [content])
  const gutterWidth = gutterWidthClass(String(lines.length).length)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!highlight) return
    const row = boxRef.current?.querySelector<HTMLElement>('[data-marked="first"]')
    row?.scrollIntoView({ block: 'center' })
  }, [highlight, content])

  return (
    <div ref={boxRef} className={PREVIEW_BOX}>
      <ol className={PREVIEW_LINES}>
        {lines.map((line, index) => {
          const number = index + 1
          const marked = markPositionOf(number, highlight)
          return (
            <li
              key={number}
              data-marked={marked}
              className={cn(PREVIEW_ROW, marked !== undefined && PREVIEW_ROW_MARKED)}
            >
              <span aria-hidden="true" className={cn(PREVIEW_GUTTER, gutterWidth)}>
                {number}
              </span>
              <span className={PREVIEW_TEXT}>{line === '' ? ' ' : line}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
