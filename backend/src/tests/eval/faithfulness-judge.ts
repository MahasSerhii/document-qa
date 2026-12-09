import type { ChatPrompt, LlmProvider } from '../../models/llm.models'

export enum Verdict {
  Supported = 'supported',
  Unsupported = 'unsupported',
  Unclear = 'unclear',
}

const VERDICT_LINE = /^\W*(UNSUPPORTED|SUPPORTED)\b/i

const JUDGE_SYSTEM = [
  'You are a strict fact checker.',
  'You get numbered passages and an answer that cites them.',
  'Reply SUPPORTED when every factual claim in the answer is stated in the passages.',
  'Reply UNSUPPORTED when the answer contains a claim the passages do not state or contradict.',
  'Start your reply with exactly one of those two words, then give a short reason.',
].join('\n')

export const judgePrompt = (passages: string[], answer: string): ChatPrompt => ({
  system: JUDGE_SYSTEM,
  user: `Passages:\n${passages.map((text, index) => `[${index + 1}] ${text}`).join('\n\n')}\n\nAnswer:\n${answer}`,
})

export const parseVerdict = (reply: string): Verdict => {
  const word = VERDICT_LINE.exec(reply)?.[1]?.toUpperCase()
  if (word === 'SUPPORTED') return Verdict.Supported
  if (word === 'UNSUPPORTED') return Verdict.Unsupported
  return Verdict.Unclear
}

export const collectText = async (stream: AsyncIterable<string>): Promise<string> => {
  let text = ''
  for await (const piece of stream) text += piece
  return text.trim()
}

export const completeText = async (provider: LlmProvider, prompt: ChatPrompt): Promise<string> =>
  collectText(provider.streamChat(prompt, new AbortController().signal).textStream)

export const share = (hits: number, total: number): number => (total === 0 ? 0 : hits / total)
