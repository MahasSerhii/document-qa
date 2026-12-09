import { Locale } from '../constants/api.enums'

const LANGUAGE_NAMES: Record<Locale, string> = {
  [Locale.En]: 'English',
  [Locale.Uk]: 'Ukrainian',
  [Locale.Cs]: 'Czech',
  [Locale.De]: 'German',
}

export const languageRule = (language: Locale): string => {
  const name = LANGUAGE_NAMES[language]
  if (language === Locale.En) return 'Write the answer in English.'
  return [
    `Write the answer in ${name}, whatever language the question or the passages are in.`,
    `If you cannot write ${name} well, begin with this sentence in English: "This model does not support ${name}, so the answer is in English." and then answer in English.`,
  ].join(' ')
}
