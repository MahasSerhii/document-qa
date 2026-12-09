export const PREVIEW_BOX =
  'max-h-[60vh] min-h-32 overflow-auto rounded-xl border border-border bg-background py-2'
export const PREVIEW_LINES = 'font-mono text-xs leading-6'
export const PREVIEW_ROW =
  'flex gap-3 px-3 [content-visibility:auto] [contain-intrinsic-size:auto_1.5rem]'
export const PREVIEW_ROW_MARKED = 'bg-warning/20'
export const PREVIEW_GUTTER = 'shrink-0 select-none text-right tabular-nums text-muted-foreground'
export const PREVIEW_TEXT = 'min-w-0 flex-1 whitespace-pre-wrap break-words'

const GUTTER_WIDTHS = ['w-[1ch]', 'w-[2ch]', 'w-[3ch]', 'w-[4ch]', 'w-[5ch]', 'w-[6ch]', 'w-[7ch]']
export const gutterWidthClass = (digits: number): string =>
  GUTTER_WIDTHS[Math.min(Math.max(digits, 1), GUTTER_WIDTHS.length) - 1] ?? 'w-[7ch]'
