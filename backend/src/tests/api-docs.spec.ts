import { ApiEndpoint, ApiEventStream, schemaComponents } from '../api/docs/api-docs'
import { StreamEventSchema } from '../api/responses/chat.response'
import { DocumentListSchema } from '../api/responses/document.response'

const DEFINITIONS_REF = '#/definitions/'

describe('api docs', () => {
  it('hoists named response schemas into components with component refs', () => {
    ApiEndpoint({ summary: 'List', response: DocumentListSchema })
    expect(schemaComponents).toHaveProperty('DocumentDto')
    expect(schemaComponents).toHaveProperty('DocumentStatus')
    expect(JSON.stringify(schemaComponents)).not.toContain(DEFINITIONS_REF)
  })

  it('describes the event stream with the StreamEvent schema', () => {
    ApiEventStream(StreamEventSchema)
    expect(schemaComponents).toHaveProperty('StreamEvent')
    expect(schemaComponents).toHaveProperty('Citation')
    expect(JSON.stringify(schemaComponents.StreamEvent)).toContain('#/components/schemas/Citation')
  })
})
