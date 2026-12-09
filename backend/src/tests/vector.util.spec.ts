import { toVectorLiteral } from '../utils/vector.util'

describe('toVectorLiteral', () => {
  it('formats numbers as a pgvector literal', () => {
    expect(toVectorLiteral([0.1, -2, 3])).toBe('[0.1,-2,3]')
  })

  it('formats an empty vector', () => {
    expect(toVectorLiteral([])).toBe('[]')
  })
})
