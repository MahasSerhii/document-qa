const CYRILLIC = /\p{Script=Cyrillic}/u
const MIN_STEM_LENGTH = 4
const FALLBACK_TRIM = 1

const CZECH_SUFFIXES = [
  'ovými',
  'ového',
  'ovému',
  'ování',
  'ostmi',
  'ností',
  'ými',
  'ých',
  'ého',
  'ému',
  'ách',
  'ích',
  'ami',
  'ech',
  'ost',
  'ům',
  'ou',
  'ím',
  'em',
  'ní',
  'é',
  'ý',
  'á',
  'í',
  'y',
  'a',
  'e',
  'i',
  'u',
  'ě',
  'o',
  'ů',
]

const UKRAINIAN_SUFFIXES = [
  'ування',
  'енням',
  'ності',
  'ість',
  'ами',
  'ями',
  'ові',
  'еві',
  'ому',
  'ого',
  'ими',
  'ення',
  'ння',
  'ах',
  'ях',
  'ою',
  'ею',
  'ій',
  'ів',
  'ам',
  'ям',
  'их',
  'им',
  'ої',
  'а',
  'я',
  'у',
  'ю',
  'и',
  'і',
  'е',
  'є',
  'о',
  'ь',
]

const bySuffixLength = (suffixes: string[]): string[] =>
  [...suffixes].sort((left, right) => right.length - left.length)

const SUFFIXES_BY_SCRIPT = {
  cyrillic: bySuffixLength(UKRAINIAN_SUFFIXES),
  latin: bySuffixLength(CZECH_SUFFIXES),
}

export const lightStem = (term: string): string => {
  const word = term.toLowerCase()
  const suffixes = CYRILLIC.test(word) ? SUFFIXES_BY_SCRIPT.cyrillic : SUFFIXES_BY_SCRIPT.latin
  const suffix = suffixes.find(
    (candidate) => word.endsWith(candidate) && word.length - candidate.length >= MIN_STEM_LENGTH,
  )
  if (suffix) return word.slice(0, -suffix.length)
  return word.length > MIN_STEM_LENGTH ? word.slice(0, -FALLBACK_TRIM) : word
}
