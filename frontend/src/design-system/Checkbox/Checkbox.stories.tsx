import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Checkbox } from './Checkbox'

const meta = {
  title: 'Form/Checkbox',
  component: Checkbox,
  args: { checked: false, onCheckedChange: () => undefined, children: 'Never show me again' },
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

export const Unchecked: Story = {}
export const Checked: Story = { args: { checked: true } }
