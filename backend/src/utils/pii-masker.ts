export enum PiiKind {
  Email = 'email',
  Iban = 'iban',
  Phone = 'phone',
}

const PATTERNS: Array<{ kind: PiiKind; pattern: RegExp; placeholder: string }> = [
  { kind: PiiKind.Email, pattern: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, placeholder: '[EMAIL]' },
  {
    kind: PiiKind.Iban,
    pattern: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,4})?\b/g,
    placeholder: '[IBAN]',
  },
  {
    kind: PiiKind.Phone,
    pattern: /(?<![\w])\+?\d[\d\s().-]{7,}\d(?![\w])/g,
    placeholder: '[PHONE]',
  },
]

export type PiiCounts = Record<PiiKind, number>

export interface MaskResult {
  text: string
  counts: PiiCounts
}

export const maskPii = (text: string): MaskResult => {
  const counts: PiiCounts = { [PiiKind.Email]: 0, [PiiKind.Iban]: 0, [PiiKind.Phone]: 0 }
  const masked = PATTERNS.reduce(
    (current, { kind, pattern, placeholder }) =>
      current.replace(pattern, () => {
        counts[kind] += 1
        return placeholder
      }),
    text,
  )
  return { text: masked, counts }
}

export const totalMasked = (counts: PiiCounts): number =>
  Object.values(counts).reduce((sum, count) => sum + count, 0)
