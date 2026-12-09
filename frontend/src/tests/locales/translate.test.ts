import { Locale } from '@generated/constants/api.enums'
import { createTranslator } from '@locales/translate'

describe('createTranslator', () => {
  it('replaces placeholders', () => {
    expect(createTranslator(Locale.En)('documents.chunks', { count: 3 })).toBe('3 chunks')
  })

  it('keeps unknown placeholders intact', () => {
    expect(createTranslator(Locale.En)('documents.chunks', { other: 1 })).toBe('{count} chunks')
  })

  it('translates to the selected locale', () => {
    expect(createTranslator(Locale.Uk)('documents.title')).toBe('Документи')
  })
})
