import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { QuestionForm } from './QuestionForm'

const meta = {
  title: 'Chat/QuestionForm',
  component: QuestionForm,
  args: {
    onAsk: () => new Promise<void>((resolve) => setTimeout(resolve, 1500)),
    options: null,
    onStop: () => undefined,
    onConfigure: () => undefined,
  },
} satisfies Meta<typeof QuestionForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
