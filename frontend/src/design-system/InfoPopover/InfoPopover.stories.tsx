import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { InfoPopover } from './InfoPopover'

const meta = {
  title: 'Feedback/InfoPopover',
  component: InfoPopover,
  args: { label: 'More information', children: 'Hybrid combines keyword and vector search.' },
} satisfies Meta<typeof InfoPopover>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
