import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { UrlIngestForm } from './UrlIngestForm'

const meta = {
  title: 'Documents/UrlIngestForm',
  component: UrlIngestForm,
  args: { onSubmit: () => new Promise<void>((resolve) => setTimeout(resolve, 1500)) },
} satisfies Meta<typeof UrlIngestForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
