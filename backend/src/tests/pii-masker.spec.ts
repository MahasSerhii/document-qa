import { maskPii, PiiKind, totalMasked } from '../utils/pii-masker'

describe('maskPii', () => {
  it('masks emails, phone numbers and IBAN-like strings and counts them', () => {
    const result = maskPii(
      'Mail jane.doe@example.com or call +420 771 259 182. IBAN CZ65 0800 0000 1920 0014 5399.',
    )
    expect(result.text).toContain('[EMAIL]')
    expect(result.text).toContain('[PHONE]')
    expect(result.text).toContain('[IBAN]')
    expect(result.text).not.toContain('jane.doe')
    expect(result.counts[PiiKind.Email]).toBe(1)
    expect(totalMasked(result.counts)).toBeGreaterThanOrEqual(3)
  })

  it('leaves ordinary text and short numbers alone', () => {
    const text = 'Version 3.2 shipped in 2024 with 12 fixes.'
    expect(maskPii(text).text).toBe(text)
  })
})
