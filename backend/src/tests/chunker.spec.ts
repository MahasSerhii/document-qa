import { chunkPages } from '../utils/chunker'

const OPTIONS = { size: 120, overlap: 30 }

describe('chunkPages', () => {
  it('keeps short text in one chunk with its page', () => {
    const chunks = chunkPages([{ page: 2, text: 'Short paragraph.' }], OPTIONS)
    expect(chunks).toEqual([{ content: 'Short paragraph.', page: 2, position: 0 }])
  })

  it('splits on paragraphs first and respects the size limit', () => {
    const text = Array.from(
      { length: 6 },
      (_, i) => `Paragraph number ${i} has some words in it.`,
    ).join('\n\n')
    const chunks = chunkPages([{ page: null, text }], OPTIONS)
    expect(chunks.length).toBeGreaterThan(1)
    expect(
      chunks.every((chunk) => chunk.content.length <= OPTIONS.size + OPTIONS.overlap + 2),
    ).toBe(true)
    expect(chunks.map((chunk) => chunk.position)).toEqual(chunks.map((_, index) => index))
  })

  it('starts a new block at a markdown heading', () => {
    const chunks = chunkPages([{ page: null, text: 'Intro line\n# Heading\nBody text' }], {
      size: 1000,
      overlap: 0,
    })
    expect(chunks[0]?.content).toContain('# Heading')
  })

  it('overlaps consecutive chunks', () => {
    const text =
      'alpha beta gamma delta epsilon.\n\nzeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau.'
    const [first, second] = chunkPages([{ page: null, text }], { size: 60, overlap: 20 })
    const tail = first?.content.split(' ').slice(-1)[0] ?? ''
    expect(second?.content).toContain(tail)
  })

  it('hard-splits a block longer than the size', () => {
    const chunks = chunkPages([{ page: null, text: 'x'.repeat(300) }], { size: 100, overlap: 0 })
    expect(chunks).toHaveLength(3)
  })

  it('ignores empty pages', () => {
    expect(chunkPages([{ page: 1, text: '   \n\n  ' }], OPTIONS)).toEqual([])
  })
})
