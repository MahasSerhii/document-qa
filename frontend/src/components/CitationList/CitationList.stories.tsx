import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { CitationList } from './CitationList'

const meta = { title: 'Chat/CitationList', component: CitationList } satisfies Meta<
  typeof CitationList
>

export default meta
type Story = StoryObj<typeof meta>

export const WithCitations: Story = {
  args: {
    citations: [
      {
        index: 1,
        chunkId: 'c1',
        documentId: 'd1',
        documentTitle: 'Handbook',
        page: 2,
        quote: 'Daily snapshots are kept for 35 days.',
      },
      {
        index: 2,
        chunkId: 'c2',
        documentId: 'd2',
        documentTitle: 'Plans',
        page: null,
        quote: 'Starter costs 4 euros per month.',
      },
    ],
  },
}

export const Empty: Story = { args: { citations: [] } }
