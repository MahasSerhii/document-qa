import { Locale } from '../constants/api.enums'

import { SmallTalkKind } from '../models/small-talk.types'
import { smallTalkReply } from '../utils/small-talk.replies'

describe('smallTalkReply', () => {
  it('answers in the visitor language and picks among the variants', () => {
    expect(smallTalkReply(SmallTalkKind.Greeting, Locale.Uk, () => 0)).toMatch(/Привіт/)
    expect(smallTalkReply(SmallTalkKind.Thanks, Locale.De, () => 0)).toMatch(/Gern geschehen/)
    expect(smallTalkReply(SmallTalkKind.Farewell, Locale.En, () => 99)).toBeTruthy()
  })

  it('has a reply for every situation in every language', () => {
    for (const language of Object.values(Locale))
      for (const kind of Object.values(SmallTalkKind))
        expect(smallTalkReply(kind, language, () => 0).length).toBeGreaterThan(10)
  })
})
