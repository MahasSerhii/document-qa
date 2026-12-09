import { buildTsQuery } from '../utils/tsquery.util'

describe('buildTsQuery', () => {
  it('joins unique lower-cased words with OR', () => {
    expect(buildTsQuery('Backups BACKUPS nightly')).toBe('backups | nightly')
  })

  it('drops short words and punctuation, keeps non-latin letters', () => {
    expect(buildTsQuery('Is it ok? Як працює резервне копіювання!')).toBe(
      'працює | резервне | копіювання',
    )
  })

  it('caps the number of terms and returns an empty string for no words', () => {
    const many = Array.from({ length: 40 }, (_, index) => `word${index}`).join(' ')
    expect(buildTsQuery(many).split(' | ')).toHaveLength(24)
    expect(buildTsQuery('?! ..')).toBe('')
  })
})
