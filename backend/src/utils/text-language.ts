export enum TextSearchConfig {
  English = 'english',
  German = 'german',
  Simple = 'simple',
}

const SAMPLE_CHARACTERS = 20000
const MIN_STOPWORD_HITS = 3
const CYRILLIC_SHARE = 0.3
const WORD = /[\p{L}]+/gu
const CYRILLIC = /\p{Script=Cyrillic}/u

const STOPWORDS: Record<TextSearchConfig.English | TextSearchConfig.German | 'czech', string[]> = {
  [TextSearchConfig.English]: [
    'the',
    'and',
    'of',
    'to',
    'is',
    'in',
    'that',
    'for',
    'with',
    'are',
    'this',
    'be',
  ],
  [TextSearchConfig.German]: [
    'der',
    'die',
    'das',
    'und',
    'ist',
    'nicht',
    'ein',
    'eine',
    'mit',
    'von',
    'den',
    'zu',
    'für',
    'auf',
  ],
  czech: [
    'je',
    'se',
    'na',
    'že',
    'nebo',
    'jako',
    'pro',
    'jsou',
    'byl',
    'který',
    'které',
    'když',
    'ale',
    'jeho',
  ],
}

const hits = (words: string[], list: string[]): number => {
  const known = new Set(list)
  return words.reduce((total, word) => total + (known.has(word) ? 1 : 0), 0)
}

export const detectTextSearchConfig = (text: string): TextSearchConfig => {
  const sample = text.slice(0, SAMPLE_CHARACTERS).toLowerCase()
  const words = sample.match(WORD) ?? []
  if (words.length === 0) return TextSearchConfig.Simple
  const cyrillic = words.filter((word) => CYRILLIC.test(word)).length
  if (cyrillic / words.length >= CYRILLIC_SHARE) return TextSearchConfig.Simple
  const english = hits(words, STOPWORDS[TextSearchConfig.English])
  const german = hits(words, STOPWORDS[TextSearchConfig.German])
  const czech = hits(words, STOPWORDS.czech)
  const best = Math.max(english, german, czech)
  if (best < MIN_STOPWORD_HITS) return TextSearchConfig.Simple
  if (best === english && english > german && english > czech) return TextSearchConfig.English
  if (best === german && german > english && german > czech) return TextSearchConfig.German
  return TextSearchConfig.Simple
}
