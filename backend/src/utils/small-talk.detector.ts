import { SmallTalkKind } from '../models/small-talk.types'

const MAX_EXTRA_WORDS = 2
const NOT_LETTERS_OR_DIGITS = /[^\p{L}\p{N}\s]/gu
const SPACES = /\s+/g

interface Phrases {
  allowsSuffix: boolean
  phrases: string[]
}

const PHRASES: Record<SmallTalkKind, Phrases> = {
  [SmallTalkKind.Greeting]: {
    allowsSuffix: true,
    phrases: [
      'hi',
      'hello',
      'hey',
      'hiya',
      'good morning',
      'good afternoon',
      'good evening',
      'greetings',
      'привіт',
      'вітаю',
      'добрий день',
      'доброго дня',
      'доброго ранку',
      'добрий ранок',
      'добрий вечір',
      'доброго вечора',
      'здоров',
      'ahoj',
      'čau',
      'cau',
      'nazdar',
      'dobrý den',
      'dobré ráno',
      'dobrý večer',
      'dobré odpoledne',
      'hallo',
      'guten tag',
      'guten morgen',
      'guten abend',
      'servus',
      'moin',
      'grüß dich',
      'grüß gott',
    ],
  },
  [SmallTalkKind.HowAreYou]: {
    allowsSuffix: false,
    phrases: [
      'how are you',
      'how are you doing',
      'hows it going',
      'how is it going',
      'whats up',
      'how do you do',
      'як справи',
      'як ся маєш',
      'як ти',
      'як у тебе справи',
      'як ваші справи',
      'jak se máš',
      'jak se mas',
      'jak se máte',
      'jak to jde',
      'co nového',
      'wie geht es dir',
      'wie geht es ihnen',
      'wie gehts',
      'wie geht s',
      'was gibt es neues',
    ],
  },
  [SmallTalkKind.Thanks]: {
    allowsSuffix: true,
    phrases: [
      'thanks',
      'thank you',
      'thx',
      'cheers',
      'many thanks',
      'great thanks',
      'дякую',
      'дякуємо',
      'дякую вам',
      'спасибі',
      'щиро дякую',
      'велике дякую',
      'děkuji',
      'děkuju',
      'díky',
      'dík',
      'moc děkuji',
      'moc díky',
      'danke',
      'vielen dank',
      'danke schön',
      'dankeschön',
      'besten dank',
    ],
  },
  [SmallTalkKind.Farewell]: {
    allowsSuffix: true,
    phrases: [
      'bye',
      'goodbye',
      'see you',
      'see you later',
      'good night',
      'take care',
      'бувай',
      'бувайте',
      'до побачення',
      'па',
      'па па',
      'на добраніч',
      'до зустрічі',
      'nashledanou',
      'na shledanou',
      'sbohem',
      'dobrou noc',
      'měj se',
      'mej se',
      'tschüss',
      'tschüs',
      'auf wiedersehen',
      'bis bald',
      'gute nacht',
      'ciao',
    ],
  },
  [SmallTalkKind.WhoAreYou]: {
    allowsSuffix: false,
    phrases: [
      'who are you',
      'what are you',
      'what can you do',
      'what do you do',
      'help',
      'help me',
      'how can you help',
      'хто ти',
      'хто ви',
      'що ти вмієш',
      'що ти можеш',
      'що ви вмієте',
      'допоможи',
      'допоможіть',
      'допомога',
      'kdo jsi',
      'kdo jste',
      'co umíš',
      'co umíte',
      'co umis',
      'co dokážeš',
      'pomoc',
      'pomoz mi',
      'pomozte mi',
      'wer bist du',
      'wer sind sie',
      'was kannst du',
      'was können sie',
      'hilfe',
      'hilf mir',
    ],
  },
}

const normalise = (text: string): string =>
  text.toLowerCase().replace(NOT_LETTERS_OR_DIGITS, ' ').replace(SPACES, ' ').trim()

const wordCount = (text: string): number => text.split(' ').length

const matches = (message: string, phrase: string, allowsSuffix: boolean): boolean => {
  if (message === phrase) return true
  if (!allowsSuffix || !message.startsWith(`${phrase} `)) return false
  return wordCount(message) <= wordCount(phrase) + MAX_EXTRA_WORDS
}

export const detectSmallTalk = (message: string): SmallTalkKind | null => {
  const text = normalise(message)
  if (!text) return null
  for (const kind of Object.values(SmallTalkKind)) {
    const { phrases, allowsSuffix } = PHRASES[kind]
    if (phrases.some((phrase) => matches(text, normalise(phrase), allowsSuffix))) return kind
  }
  return null
}
