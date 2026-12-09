import { DocumentSourceType } from '@generated/constants/api.enums'

import { getDocumentExtension } from '@utils/document-extension'

const file = (sourceRef: string) => ({ sourceType: DocumentSourceType.File, sourceRef })

describe('getDocumentExtension', () => {
  it('returns the upper-cased extension of a file', () => {
    expect(getDocumentExtension(file('handbook.md'))).toBe('MD')
    expect(getDocumentExtension(file('Report.final.PDF'))).toBe('PDF')
  })

  it('returns null when the name has no usable extension', () => {
    expect(getDocumentExtension(file('README'))).toBeNull()
    expect(getDocumentExtension(file('.env'))).toBeNull()
    expect(getDocumentExtension(file('notes.'))).toBeNull()
  })

  it('labels web sources as URL', () => {
    expect(
      getDocumentExtension({
        sourceType: DocumentSourceType.Url,
        sourceRef: 'https://example.com/a.html',
      }),
    ).toBe('URL')
  })
})
