import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { SourceText } from './SourceText'

const content = [
  '# Plans',
  '',
  'Starter costs 4 euros',
  'per month.',
  '',
  'Pro costs 9 euros.',
].join('\n')

const meta = { title: 'Documents/SourceText', component: SourceText } satisfies Meta<
  typeof SourceText
>

export default meta
type Story = StoryObj<typeof meta>

export const WithHighlight: Story = { args: { content, highlight: { start: 3, end: 4 } } }
export const NoHighlight: Story = { args: { content, highlight: null } }
