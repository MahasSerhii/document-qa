import type { DocumentDto } from '@generated/openapi'

export const filterDocuments = (documents: DocumentDto[], query: string): DocumentDto[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return documents
  return documents.filter((document) => {
    const text =
      `${document.title} ${document.description ?? ''} ${document.sourceRef}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}
