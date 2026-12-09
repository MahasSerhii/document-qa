import { DocumentSourceType, DocumentStatus } from '@generated/constants/api.enums'
import type { DocumentDto } from '@generated/openapi'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { DocumentList } from './DocumentList'

const makeDocument = (
  id: string,
  title: string,
  status: DocumentStatus,
  errorMessage: string | null = null,
): DocumentDto => ({
  id,
  title,
  status,
  errorMessage,
  description: null,
  isDefault: false,
  isActive: true,
  sourceType: DocumentSourceType.File,
  sourceRef: `${title}.md`,
  chunkCount: status === DocumentStatus.Ready ? 12 : 0,
  createdAt: '2026-01-01T10:00:00.000Z',
})

const meta = {
  title: 'Documents/DocumentList',
  component: DocumentList,
  args: {
    onRemove: async () => undefined,
    onDescribe: async () => undefined,
    onToggle: async () => undefined,
  },
} satisfies Meta<typeof DocumentList>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = { args: { documents: [] } }

export const AllStatuses: Story = {
  args: {
    documents: [
      makeDocument('1', 'Handbook', DocumentStatus.Ready),
      makeDocument('2', 'Plans', DocumentStatus.Processing),
      makeDocument('3', 'Support', DocumentStatus.Pending),
      { ...makeDocument('0', 'About this demo', DocumentStatus.Ready), isDefault: true },
      {
        ...makeDocument('5', 'Pricing', DocumentStatus.Ready),
        description: 'Plans and prices for 2026.',
      },
      makeDocument(
        '4',
        'Broken file',
        DocumentStatus.Failed,
        'The document contains no readable text',
      ),
    ],
  },
}
