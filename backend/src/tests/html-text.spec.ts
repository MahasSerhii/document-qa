import { extractMainText } from '../utils/html-text'

describe('extractMainText', () => {
  it('drops chrome, prefers <main> and keeps headings', () => {
    const html = `<html><head><title>My &amp; Page</title><style>p{}</style></head>
      <body><nav>Menu links</nav><main><h1>Title</h1><p>First paragraph.</p><script>alert(1)</script></main><footer>Footer</footer></body></html>`
    const result = extractMainText(html)
    expect(result.title).toBe('My & Page')
    expect(result.text).toContain('# Title')
    expect(result.text).toContain('First paragraph.')
    expect(result.text).not.toContain('Menu links')
    expect(result.text).not.toContain('alert')
    expect(result.text).not.toContain('Footer')
  })

  it('uses the whole body when there is no main or article', () => {
    const result = extractMainText('<body><div>One</div><p>Two</p></body>')
    expect(result.text).toBe('One\n\nTwo')
  })

  it('stays fast on unclosed tags', () => {
    const startedAt = Date.now()
    extractMainText('<script>'.repeat(200_000))
    extractMainText('<div><p>'.repeat(200_000))
    expect(Date.now() - startedAt).toBeLessThan(1500)
  })
})
