import { CLICKABLE, DISABLED_STATE, FOCUS_RING } from './focus.styles'

export const SWITCH_TRACK = [
  'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent',
  'transition-colors',
  CLICKABLE,
  ...FOCUS_RING,
  ...DISABLED_STATE,
]
export const SWITCH_TRACK_ON = 'bg-primary'
export const SWITCH_TRACK_OFF = 'bg-muted-foreground/40'
export const SWITCH_THUMB =
  'pointer-events-none inline-block size-4 rounded-full bg-background shadow transition-transform'
export const SWITCH_THUMB_ON = 'translate-x-4'
export const SWITCH_THUMB_OFF = 'translate-x-0.5'
