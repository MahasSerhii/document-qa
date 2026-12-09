import { RetrievalMode } from '@generated/constants/api.enums'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ChatStatus, type ChatTurn } from '@app-types/chat.types'
import { INITIAL_ANSWER } from '@hooks/chatReducer'

import { ChatThread } from './ChatThread'

const TURNS: ChatTurn[] = [
  {
    id: 1,
    question: 'What is the refund window?',
    mode: RetrievalMode.Hybrid,
    answer: {
      ...INITIAL_ANSWER,
      status: ChatStatus.Done,
      answer: 'Refunds are possible within 30 days.',
    },
  },
]

const meta = {
  title: 'Chat/ChatThread',
  component: ChatThread,
  args: {
    turns: TURNS,
    isStreaming: false,
    isEditing: false,
    onEditLast: () => undefined,
    onCancelEdit: () => undefined,
    onSubmitEdit: async () => undefined,
  },
} satisfies Meta<typeof ChatThread>

export default meta
type Story = StoryObj<typeof meta>

export const WithEditableQuestion: Story = {}
export const Empty: Story = { args: { turns: [] } }
export const EditingInPlace: Story = { args: { isEditing: true } }
