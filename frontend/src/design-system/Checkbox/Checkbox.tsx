import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

import { cn } from '../utils/cn'
import { CHECKBOX_INPUT, CHECKBOX_ROW } from '../styles'

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  children: ReactNode
}

export const Checkbox = ({
  checked,
  onCheckedChange,
  children,
  className,
  id,
  ...rest
}: CheckboxProps) => {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <label htmlFor={inputId} className={cn(CHECKBOX_ROW, className)}>
      <input
        {...rest}
        id={inputId}
        type="checkbox"
        checked={checked}
        className={cn(CHECKBOX_INPUT)}
        onChange={(event) => onCheckedChange(event.target.checked)}
      />
      {children}
    </label>
  )
}
