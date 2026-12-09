import { AnswerOutcome, RetrievalMode } from '@generated/constants/api.enums'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ChatStatus, type ChatState } from '@app-types/chat.types'

import { AnswerPanel } from './AnswerPanel'

const BASE: ChatState = {
  status: ChatStatus.Idle,
  answer: '',
  citations: [],
  outcome: null,
  usage: null,
  retrieval: null,
  error: null,
}
const USAGE = {
  tokensIn: 420,
  tokensOut: 38,
  costUsd: 0.00009,
  latencyMs: 1240,
  model: 'gpt-4o-mini',
}

const meta = { title: 'Chat/AnswerPanel', component: AnswerPanel } satisfies Meta<
  typeof AnswerPanel
>

export default meta
type Story = StoryObj<typeof meta>

export const Waiting: Story = { args: { state: { ...BASE, status: ChatStatus.Streaming } } }

export const Answered: Story = {
  args: {
    state: {
      ...BASE,
      status: ChatStatus.Done,
      answer: 'Daily snapshots are kept for 35 days [1].',
      outcome: AnswerOutcome.Answered,
      citations: [
        {
          index: 1,
          chunkId: 'c1',
          documentId: 'd1',
          documentTitle: 'Handbook',
          page: 2,
          quote: 'Daily snapshots are kept for 35 days.',
        },
      ],
      usage: USAGE,
      retrieval: { mode: RetrievalMode.Hybrid, passages: 6 },
    },
  },
}

export const Refused: Story = {
  args: {
    state: { ...BASE, status: ChatStatus.Done, outcome: AnswerOutcome.Refused, usage: USAGE },
  },
}

export const Failed: Story = {
  args: { state: { ...BASE, status: ChatStatus.Failed, error: new Error('failed') } },
}
