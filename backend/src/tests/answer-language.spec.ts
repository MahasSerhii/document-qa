import { Locale } from '../constants/api.enums'

import { languageRule } from '../utils/answer-language'

describe('languageRule', () => {
  it('asks for plain English without a fallback notice', () => {
    expect(languageRule(Locale.En)).toBe('Write the answer in English.')
  })

  it.each([
    [Locale.Uk, 'Ukrainian'],
    [Locale.Cs, 'Czech'],
    [Locale.De, 'German'],
  ])('names the language and gives an English fallback for %s', (locale, name) => {
    const rule = languageRule(locale)
    expect(rule).toContain(`Write the answer in ${name}`)
    expect(rule).toContain(`This model does not support ${name}`)
  })
})
