import { FakeProvider } from '../providers/fake.provider'
import {
  collectText,
  completeText,
  judgePrompt,
  parseVerdict,
  share,
  Verdict,
} from './eval/faithfulness-judge'

describe('parseVerdict', () => {
  it.each([
    ['SUPPORTED. Every claim is in passage 1.', Verdict.Supported],
    ['  supported', Verdict.Supported],
    ['UNSUPPORTED: the price is not mentioned', Verdict.Unsupported],
    ['**Unsupported** - invented number', Verdict.Unsupported],
    ['I think it is fine', Verdict.Unclear],
    ['', Verdict.Unclear],
  ])('reads %j as %s', (reply, verdict) => {
    expect(parseVerdict(reply)).toBe(verdict)
  })
})

describe('judge helpers', () => {
  it('numbers the passages and includes the answer', () => {
    const prompt = judgePrompt(['First text', 'Second text'], 'The answer [1].')
    expect(prompt.user).toContain('[1] First text')
    expect(prompt.user).toContain('[2] Second text')
    expect(prompt.user).toContain('The answer [1].')
    expect(prompt.system).toContain('SUPPORTED')
  })

  it('collects a streamed reply into one trimmed text', async () => {
    const stream = (async function* () {
      yield ' Hello '
      yield 'world '
    })()
    expect(await collectText(stream)).toBe('Hello world')
  })

  it('asks a provider for a complete reply', async () => {
    const reply = await completeText(new FakeProvider(8), { system: 's', user: 'no passages' })
    expect(reply).toBe('NOT_FOUND')
  })

  it('computes a share and treats an empty group as zero', () => {
    expect(share(1, 4)).toBe(0.25)
    expect(share(0, 0)).toBe(0)
  })
})
