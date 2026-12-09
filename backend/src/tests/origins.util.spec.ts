import { allowedOrigins } from '../utils/origins.util'

describe('allowedOrigins', () => {
  it('allows both loopback spellings in development', () => {
    expect(allowedOrigins('http://127.0.0.1:3000', true)).toEqual([
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ])
  })

  it('keeps only the configured origin in production', () => {
    expect(allowedOrigins('http://127.0.0.1:3000', false)).toEqual(['http://127.0.0.1:3000'])
  })

  it('never widens a real domain', () => {
    expect(allowedOrigins('https://qa.example.com', true)).toEqual(['https://qa.example.com'])
  })
})
