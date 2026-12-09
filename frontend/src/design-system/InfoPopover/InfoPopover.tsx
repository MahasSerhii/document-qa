'use client'

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { Button } from '../Button/Button'
import { cn } from '../utils/cn'
import { ButtonSize, ButtonVariant } from '../Button/Button.types'
import { InfoIcon } from '../Icons/Icons'
import { Show } from '../Show/Show'
import {
  POPOVER_ALIGN,
  POPOVER_PANEL,
  POPOVER_PLACEMENT,
  POPOVER_ROOT,
  PopoverAlign,
  PopoverPlacement,
} from '../styles'

const ESCAPE_KEY = 'Escape'
const SCREEN_MARGIN = 8

export type InfoPopoverProps = {
  label: string
  children: ReactNode
  placement?: PopoverPlacement
}

export const InfoPopover = ({
  label,
  children,
  placement = PopoverPlacement.Below,
}: InfoPopoverProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [align, setAlign] = useState(PopoverAlign.Start)
  const rootRef = useRef<HTMLSpanElement>(null)
  const panelRef = useRef<HTMLSpanElement>(null)
  const panelId = useId()
  const toggle = useCallback(() => setIsOpen((open) => !open), [])

  useLayoutEffect(() => {
    if (!isOpen) {
      setAlign(PopoverAlign.Start)
      return
    }
    const rect = panelRef.current?.getBoundingClientRect()
    if (rect && rect.right > window.innerWidth - SCREEN_MARGIN) setAlign(PopoverAlign.End)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return undefined
    const close = () => setIsOpen(false)
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return
      close()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) close()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  return (
    <span ref={rootRef} className={POPOVER_ROOT}>
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.IconSm}
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
      >
        <InfoIcon className="size-4" />
      </Button>
      <Show when={isOpen}>
        <span
          ref={panelRef}
          id={panelId}
          role="note"
          className={cn(POPOVER_PANEL, POPOVER_PLACEMENT[placement], POPOVER_ALIGN[align])}
        >
          {children}
        </span>
      </Show>
    </span>
  )
}
