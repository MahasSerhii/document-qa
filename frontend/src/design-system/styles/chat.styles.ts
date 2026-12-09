export const THREAD =
  'flex h-[55dvh] min-h-40 flex-col gap-4 overflow-y-auto pr-1 lg:h-auto lg:min-h-0 lg:flex-1'
export const CHAT_COLUMN = 'flex flex-col gap-4 lg:min-h-0 lg:flex-1'
export const MESSAGE_USER = 'flex items-start justify-end gap-2'
export const BUBBLE_USER =
  'max-w-[85%] whitespace-pre-wrap rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground'
export const BUBBLE_ASSISTANT =
  'max-w-full rounded-2xl border border-border bg-card px-3 py-2 text-card-foreground'
export const EDITABLE_MESSAGE =
  'ml-auto w-full max-w-[85%] rounded-2xl border border-border bg-card p-2'
export const EMPTY_THREAD = 'py-10 text-center text-sm text-muted-foreground'

export const COMPOSER_BOX =
  'relative rounded-2xl border border-border bg-background focus-within:ring-2 focus-within:ring-ring'
export const COMPOSER_FIELD = 'field-sizing-content max-h-40 min-h-12 resize-none py-3 pl-4 pr-24'
export const COMPOSER_ACTIONS = 'absolute bottom-1.5 right-1.5 flex items-center gap-1'
export const COMPOSER_TOOLS = 'flex flex-wrap items-center gap-x-4 gap-y-2'
export const COMPOSER_TOOL = 'flex items-center gap-1'
const COMPOSER_SELECT_BASE = 'h-8 py-0 text-xs'
export const COMPOSER_SELECT_MODEL = `${COMPOSER_SELECT_BASE} w-52 max-w-full truncate`
export const COMPOSER_SELECT_MODE = `${COMPOSER_SELECT_BASE} w-28`
