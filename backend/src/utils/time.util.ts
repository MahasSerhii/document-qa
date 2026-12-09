import { MILLISECONDS_PER_SECOND } from '../constants/time.constants'

export const SECONDS_PER_HOUR = 3600
export const ONE_HOUR_MS = SECONDS_PER_HOUR * MILLISECONDS_PER_SECOND

export const nowMs = (): number => Date.now()
export const elapsedMs = (startedAt: number): number => nowMs() - startedAt
