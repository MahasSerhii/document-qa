import { ErrorCode } from '@generated/constants/api.enums'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ApiError } from '@requests/api-error'

import { ErrorNotice } from './ErrorNotice'

const meta = { title: 'Feedback/ErrorNotice', component: ErrorNotice } satisfies Meta<
  typeof ErrorNotice
>

export default meta
type Story = StoryObj<typeof meta>

export const Network: Story = { args: { error: new Error('Failed to fetch') } }
export const TooManyDocuments: Story = {
  args: {
    error: new ApiError({
      code: ErrorCode.TooManyDocuments,
      message: 'Limit of 20 documents reached',
      status: 409,
      requestId: '1a2b3c4d-0000',
    }),
  },
}
export const CapacityReached: Story = {
  args: {
    error: new ApiError({
      code: ErrorCode.CapacityReached,
      message: 'The demo storage is full, try again later',
      status: 503,
      requestId: '1a2b3c4d-0000',
    }),
  },
}
