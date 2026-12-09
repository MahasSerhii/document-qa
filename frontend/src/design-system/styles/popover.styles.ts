export enum PopoverAlign {
  Start = 'start',
  End = 'end',
}

export enum PopoverPlacement {
  Below = 'below',
  Above = 'above',
}

export const POPOVER_ROOT = 'relative inline-flex'
export const POPOVER_PANEL = [
  'absolute z-10 w-72 max-w-[calc(100vw-1rem)] rounded-xl border border-border',
  'bg-card p-3 text-sm font-normal leading-relaxed text-card-foreground shadow-md',
]
export const POPOVER_PLACEMENT: Record<PopoverPlacement, string> = {
  [PopoverPlacement.Below]: 'top-full mt-2',
  [PopoverPlacement.Above]: 'bottom-full mb-2',
}

export const POPOVER_ALIGN: Record<PopoverAlign, string> = {
  [PopoverAlign.Start]: 'left-0',
  [PopoverAlign.End]: 'right-0',
}
