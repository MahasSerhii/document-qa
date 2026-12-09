import { detectSmallTalk } from '../utils/small-talk.detector'
import { SmallTalkKind } from '../models/small-talk.types'

describe('detectSmallTalk', () => {
  it.each([
    ['Hi!', SmallTalkKind.Greeting],
    ['hello there', SmallTalkKind.Greeting],
    ['Привіт', SmallTalkKind.Greeting],
    ['Dobrý den!', SmallTalkKind.Greeting],
    ['Guten Morgen', SmallTalkKind.Greeting],
    ['How are you?', SmallTalkKind.HowAreYou],
    ['Як справи?', SmallTalkKind.HowAreYou],
    ['Wie geht es dir?', SmallTalkKind.HowAreYou],
    ['thanks a lot', SmallTalkKind.Thanks],
    ['Дякую!', SmallTalkKind.Thanks],
    ['Děkuji', SmallTalkKind.Thanks],
    ['bye', SmallTalkKind.Farewell],
    ['До побачення', SmallTalkKind.Farewell],
    ['Who are you?', SmallTalkKind.WhoAreYou],
    ['Що ти вмієш?', SmallTalkKind.WhoAreYou],
  ])('recognises "%s"', (message, kind) => {
    expect(detectSmallTalk(message)).toBe(kind)
  })

  it.each([
    'Hi, what is the refund policy?',
    'Що це за застосунок?',
    'Thanks for the refund policy, but how long does it take?',
    'What is the hello world example?',
    '',
    '   ',
  ])('treats "%s" as a real question', (message) => {
    expect(detectSmallTalk(message)).toBeNull()
  })
})
