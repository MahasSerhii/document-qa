import type { ChunkOptions, ParsedPage, TextChunk } from '../models/documents.models'

const PARAGRAPH_BREAK = /\n\s*\n/
const HEADING_LINE = /^#{1,6}\s/
const SENTENCE_END = /(?<=[.!?])\s+/
const WORD_BOUNDARY = /\s/

const splitBlocks = (text: string): string[] =>
  text
    .split(PARAGRAPH_BREAK)
    .flatMap((paragraph) => {
      const lines = paragraph.split('\n')
      const headingAt = lines.findIndex((line, index) => index > 0 && HEADING_LINE.test(line))
      return headingAt > 0
        ? [lines.slice(0, headingAt).join('\n'), lines.slice(headingAt).join('\n')]
        : [paragraph]
    })
    .map((block) => block.trim())
    .filter(Boolean)

const splitLongBlock = (block: string, size: number): string[] => {
  if (block.length <= size) return [block]
  const pieces: string[] = []
  let current = ''
  for (const sentence of block.split(SENTENCE_END)) {
    if (current && current.length + sentence.length + 1 > size) {
      pieces.push(current)
      current = ''
    }
    current = current ? `${current} ${sentence}` : sentence
    while (current.length > size) {
      pieces.push(current.slice(0, size))
      current = current.slice(size)
    }
  }
  if (current) pieces.push(current)
  return pieces
}

const tailForOverlap = (text: string, overlap: number): string => {
  if (overlap <= 0 || text.length <= overlap) return overlap > 0 ? text : ''
  const tail = text.slice(-overlap)
  const firstSpace = tail.search(WORD_BOUNDARY)
  return firstSpace >= 0 ? tail.slice(firstSpace + 1) : tail
}

export const chunkPages = (pages: ParsedPage[], options: ChunkOptions): TextChunk[] => {
  const chunks: TextChunk[] = []
  for (const { page, text } of pages) {
    const pieces = splitBlocks(text).flatMap((block) => splitLongBlock(block, options.size))
    let current = ''
    const flush = () => {
      if (!current.trim()) return
      chunks.push({ content: current.trim(), page, position: chunks.length })
    }
    for (const piece of pieces) {
      if (current && current.length + piece.length + 2 > options.size) {
        flush()
        current = tailForOverlap(current, options.overlap)
      }
      current = current ? `${current}\n\n${piece}` : piece
    }
    flush()
  }
  return chunks
}
