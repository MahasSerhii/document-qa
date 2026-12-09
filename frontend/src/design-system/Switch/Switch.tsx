import type { ButtonHTMLAttributes } from 'react'

import { cn } from '../utils/cn'
import {
  SWITCH_THUMB,
  SWITCH_THUMB_OFF,
  SWITCH_THUMB_ON,
  SWITCH_TRACK,
  SWITCH_TRACK_OFF,
  SWITCH_TRACK_ON,
} from '../styles'

export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role'> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
}

export const Switch = ({
  checked,
  onCheckedChange,
  label,
  className,
  onClick,
  ...rest
}: SwitchProps) => (
  <button
    type="button"
    {...rest}
    role="switch"
    aria-checked={checked}
    aria-label={label}
    title={label}
    className={cn(SWITCH_TRACK, checked ? SWITCH_TRACK_ON : SWITCH_TRACK_OFF, className)}
    onClick={(event) => {
      onClick?.(event)
      onCheckedChange(!checked)
    }}
  >
    <span className={cn(SWITCH_THUMB, checked ? SWITCH_THUMB_ON : SWITCH_THUMB_OFF)} />
  </button>
)
