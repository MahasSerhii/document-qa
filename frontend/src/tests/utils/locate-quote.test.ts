import { locateQuote } from '@utils/locate-quote'

const content = [
  '# Plans',
  '',
  'Starter costs 4 euros',
  'per month.',
  '',
  'Pro costs 9 euros.',
].join('\n')

describe('locateQuote', () => {
  it('finds a quote across line breaks, ignoring case and spacing', () => {
    expect(locateQuote(content, 'starter COSTS 4   euros per month.')).toEqual({ start: 3, end: 4 })
  })

  it('finds a single line', () => {
    expect(locateQuote(content, 'Pro costs 9 euros.')).toEqual({ start: 6, end: 6 })
  })

  it('falls back to the beginning of the quote when the rest differs', () => {
    const long =
      'Starter costs 4 euros per month. And then something that is not in the text at all'
    expect(locateQuote(content, long)?.start).toBe(3)
  })

  it('returns null for an empty or unknown quote', () => {
    expect(locateQuote(content, '   ')).toBeNull()
    expect(locateQuote(content, 'Enterprise')).toBeNull()
  })
})
