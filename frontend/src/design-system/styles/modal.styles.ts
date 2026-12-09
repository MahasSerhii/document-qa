export enum ModalSize {
  Md = 'md',
  Lg = 'lg',
}

export const MODAL_OVERLAY =
  'fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm'
export const MODAL_PANEL = [
  'flex max-h-[90vh] w-full flex-col gap-4 overflow-y-auto',
  'rounded-2xl border border-border-strong bg-card p-6 text-card-foreground shadow-lg',
]
export const MODAL_SIZE: Record<ModalSize, string> = {
  [ModalSize.Md]: 'max-w-md',
  [ModalSize.Lg]: 'max-w-4xl',
}
