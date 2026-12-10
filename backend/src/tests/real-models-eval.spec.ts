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
const THRESHOLD_START = 0.3
const THRESHOLD_END = 0.9
const THRESHOLD_STEP = 0.01
const TABLE_EVERY = 5
const MAX_FALSE_REFUSAL = 0.05
const SCORE_DECIMALS = 3
const LIST_SIZE = 6
const QUESTION_WIDTH = 70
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

interface ScoredQuestion {
  question: string
  answerable: boolean
  vector: number
  keyword: number
}

const scoreQuestion = async (golden: GoldenQuestion): Promise<ScoredQuestion> => {
  const vectorHits = await index.search(golden.question, RetrievalMode.Vector, 0)
  const keywordHits = await index.search(golden.question, RetrievalMode.Keyword, 0)
  return {
    question: golden.question,
    answerable: golden.evidence !== null,
    vector: Math.max(0, ...vectorHits.candidates.map((candidate) => candidate.vectorScore ?? 0)),
    keyword: Math.max(0, ...keywordHits.candidates.map((candidate) => candidate.keywordScore ?? 0)),
  }
}

const refusalAt = (scored: ScoredQuestion[], threshold: number) => {
  const answerable = scored.filter((item) => item.answerable)
  const unanswerable = scored.filter((item) => !item.answerable)
  return {
    falseRefusal: share(
      answerable.filter((item) => item.vector < threshold).length,
      answerable.length,
    ),
    refusal: share(
      unanswerable.filter((item) => item.vector < threshold).length,
      unanswerable.length,
    ),
  }
}

const thresholds = (): number[] => {
  const steps = Math.round((THRESHOLD_END - THRESHOLD_START) / THRESHOLD_STEP)
  return Array.from({ length: steps + 1 }, (_, step) => THRESHOLD_START + step * THRESHOLD_STEP)
}

const describeItem = (item: ScoredQuestion): string =>
  `  vector ${item.vector.toFixed(SCORE_DECIMALS)}  keyword ${item.keyword.toFixed(SCORE_DECIMALS)}  ${item.question.slice(0, QUESTION_WIDTH)}`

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

const printScoreGap = (scored: ScoredQuestion[]): void => {
  const unanswerable = scored.filter((item) => !item.answerable).map((item) => item.vector)
  const answerable = scored.filter((item) => item.answerable).map((item) => item.vector)
  const highestOffTopic = Math.max(...unanswerable)
  const lowestReal = Math.min(...answerable)
  const margin = lowestReal - highestOffTopic
  const middle = (highestOffTopic + lowestReal) / 2
  print(
    `\nhighest unanswerable ${highestOffTopic.toFixed(SCORE_DECIMALS)}, lowest answerable ${lowestReal.toFixed(SCORE_DECIMALS)}, margin ${margin.toFixed(SCORE_DECIMALS)}, middle of the gap ${middle.toFixed(SCORE_DECIMALS)}`,
  )
  const inside =
    config.MIN_RETRIEVAL_SCORE > highestOffTopic && config.MIN_RETRIEVAL_SCORE <= lowestReal
  print(
    inside
      ? `MIN_RETRIEVAL_SCORE ${config.MIN_RETRIEVAL_SCORE} separates all ${scored.length} questions`
      : `WARNING: MIN_RETRIEVAL_SCORE ${config.MIN_RETRIEVAL_SCORE} does not separate the questions; set it between ${highestOffTopic.toFixed(SCORE_DECIMALS)} and ${lowestReal.toFixed(SCORE_DECIMALS)}`,
  )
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

  it('shows how well the vector score separates answerable from unanswerable questions', async () => {
    const scored = await Promise.all(QUESTIONS.map(scoreQuestion))
    const byScore = [...scored].sort((a, b) => b.vector - a.vector)
    print(`\nconfigured MIN_RETRIEVAL_SCORE ${config.MIN_RETRIEVAL_SCORE}`)
    print('\nunanswerable questions with the highest vector score (these should be refused):')
    byScore
      .filter((item) => !item.answerable)
      .slice(0, LIST_SIZE)
      .forEach((item) => print(describeItem(item)))
    print('\nanswerable questions with the lowest vector score (these must not be refused):')
    byScore
      .filter((item) => item.answerable)
      .slice(-LIST_SIZE)
      .forEach((item) => print(describeItem(item)))
    print('\nthreshold  false refusals  unanswerable refused')
    const candidates = thresholds()
    candidates
      .filter((_, position) => position % TABLE_EVERY === 0)
      .forEach((threshold) => {
        const row = refusalAt(scored, threshold)
        print(
          `${threshold.toFixed(2)}       ${percent(row.falseRefusal)}           ${percent(row.refusal)}`,
        )
      })
    const allowed = candidates.filter(
      (threshold) => refusalAt(scored, threshold).falseRefusal <= MAX_FALSE_REFUSAL,
    )
    const best = allowed[allowed.length - 1]
    if (best !== undefined) {
      const row = refusalAt(scored, best)
      print(
        `\nhighest threshold with at most ${percent(MAX_FALSE_REFUSAL)} false refusals: ${best.toFixed(2)} (refuses ${percent(row.refusal)} of unanswerable)`,
      )
    }
    printScoreGap(scored)
    expect(scored.length).toBeGreaterThan(0)
  })
})

describe(`faithfulness judged by ${config.LLM_PROVIDER} (${config.LLM_CHAT_MODEL})`, () => {
  it('judges every answer against the passages it was given', async () => {
    const unsupported: string[] = []
    const wronglyAnswered: string[] = []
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
        if (!refused) wronglyAnswered.push(golden.question)
        continue
      }
      tally.answerable += 1
      if (refused) continue
      tally.cited += resolveCitations(answer, found.candidates).length > 0 ? 1 : 0
      const texts = found.candidates.map((candidate) => candidate.content)
      const verdict = parseVerdict(await completeText(provider, judgePrompt(texts, answer)))
      if (verdict !== Verdict.Supported) unsupported.push(`${verdict}: ${golden.question}`)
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
    print('\nanswers the model judged not supported:')
    unsupported.forEach((line) => print(`  ${line}`))
    print('\nunanswerable questions that still got an answer:')
    wronglyAnswered.forEach((line) => print(`  ${line}`))
    expect(tally.answerable).toBeGreaterThan(0)
  })
})
