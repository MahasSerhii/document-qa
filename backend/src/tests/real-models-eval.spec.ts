import { RetrievalMode } from '../constants/api.enums'
import { loadConfig } from '../config/config'
import { createProvider } from '../modules/llm.module'
import { resolveCitations } from '../utils/citation.builder'
import { fitPrompt, NOT_FOUND_SENTINEL } from '../utils/prompt.builder'
import { buildEvalIndex } from './eval/eval-index'
import type { EvalIndex } from './eval/eval-index'
import { completeText, judgePrompt, parseVerdict, share, Verdict } from './eval/faithfulness-judge'
import { GOLDEN_QUESTIONS } from './eval/golden-questions'
import type { GoldenQuestion } from './eval/golden-questions'
import { MULTILINGUAL_QUESTIONS } from './eval/multilingual-questions'
import { falseRefusalRate, recall, refusalAccuracy } from './eval/retrieval-metrics'
import type { Judged } from './eval/retrieval-metrics'

const QUESTIONS: GoldenQuestion[] = [...GOLDEN_QUESTIONS, ...MULTILINGUAL_QUESTIONS]
const MODES = [RetrievalMode.Keyword, RetrievalMode.Vector, RetrievalMode.Hybrid]
const EMBED_BATCH = 16
const PERCENT = 100
const config = loadConfig()
const provider = createProvider(config)

const embed = async (texts: string[]): Promise<number[][]> => {
  const vectors: number[][] = []
  for (let start = 0; start < texts.length; start += EMBED_BATCH) {
    vectors.push(...(await provider.embed(texts.slice(start, start + EMBED_BATCH))).vectors)
  }
  return vectors
}

const percent = (value: number): string => `${(value * PERCENT).toFixed(0)}%`.padStart(5)
const print = (line: string): void => void process.stdout.write(`${line}\n`)

let index: EvalIndex

beforeAll(async () => {
  index = await buildEvalIndex(embed, config.LLM_EMBEDDING_DIMENSIONS)
})

afterAll(async () => {
  await index.db.close()
})

const judgeRetrieval = async (mode: RetrievalMode): Promise<Judged[]> => {
  const results: Judged[] = []
  for (const golden of QUESTIONS) {
    const found = await index.search(golden.question, mode, config.MIN_RETRIEVAL_SCORE)
    const evidence = golden.evidence?.toLowerCase() ?? null
    results.push({
      answerable: evidence !== null,
      foundEvidence:
        evidence !== null &&
        found.candidates.some((candidate) => candidate.content.toLowerCase().includes(evidence)),
      refused: !found.relevant,
    })
  }
  return results
}

describe(`retrieval with ${config.LLM_PROVIDER} embeddings (${config.LLM_EMBEDDING_MODEL})`, () => {
  it('reports recall, refusals and false refusals per mode', async () => {
    print('\nmode      recall  refusal  false refusals')
    for (const mode of MODES) {
      const judged = await judgeRetrieval(mode)
      print(
        `${mode.padEnd(9)} ${percent(recall(judged))}   ${percent(refusalAccuracy(judged))}   ${percent(falseRefusalRate(judged))}`,
      )
      expect(recall(judged)).toBeGreaterThanOrEqual(0)
    }
  })
})

describe(`faithfulness judged by ${config.LLM_PROVIDER} (${config.LLM_CHAT_MODEL})`, () => {
  it('judges every answer against the passages it was given', async () => {
    const tally = { answerable: 0, supported: 0, unclear: 0, cited: 0, unanswerable: 0, refused: 0 }
    for (const golden of QUESTIONS) {
      const found = await index.search(
        golden.question,
        RetrievalMode.Hybrid,
        config.MIN_RETRIEVAL_SCORE,
      )
      const { prompt } = fitPrompt(
        { question: golden.question, candidates: found.candidates, maskText: (text) => text },
        config.MAX_PROMPT_TOKENS,
      )
      const answer = found.relevant ? await completeText(provider, prompt) : NOT_FOUND_SENTINEL
      const refused = answer.startsWith(NOT_FOUND_SENTINEL)
      if (golden.evidence === null) {
        tally.unanswerable += 1
        tally.refused += refused ? 1 : 0
        continue
      }
      tally.answerable += 1
      if (refused) continue
      tally.cited += resolveCitations(answer, found.candidates).length > 0 ? 1 : 0
      const texts = found.candidates.map((candidate) => candidate.content)
      const verdict = parseVerdict(await completeText(provider, judgePrompt(texts, answer)))
      tally.supported += verdict === Verdict.Supported ? 1 : 0
      tally.unclear += verdict === Verdict.Unclear ? 1 : 0
    }
    print('\nanswered with a supported citation, judged supported by the model, unclear verdicts:')
    print(
      `answerable ${tally.answerable}: cited ${percent(share(tally.cited, tally.answerable))}, supported ${percent(share(tally.supported, tally.answerable))}, unclear ${tally.unclear}`,
    )
    print(
      `unanswerable ${tally.unanswerable}: refused ${percent(share(tally.refused, tally.unanswerable))}`,
    )
    expect(tally.answerable).toBeGreaterThan(0)
  })
})
