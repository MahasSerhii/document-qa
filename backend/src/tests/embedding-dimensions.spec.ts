import type { Pool, PoolClient } from 'pg'

import { alignEmbeddingDimensions } from '../utils/embedding-dimensions'

const fakePool = (size: number | undefined) => {
  const statements: string[] = []
  const client = {
    query: vi.fn((sql: string) => {
      statements.push(sql)
      return Promise.resolve({ rows: [] })
    }),
    release: vi.fn(),
  } as unknown as PoolClient
  const pool = {
    query: vi.fn().mockResolvedValue({ rows: size === undefined ? [] : [{ size }] }),
    connect: vi.fn().mockResolvedValue(client),
  } as unknown as Pool
  return { pool, client, statements }
}

describe('alignEmbeddingDimensions', () => {
  it('does nothing when the column already has the wanted size', async () => {
    const { pool, client } = fakePool(768)
    expect(await alignEmbeddingDimensions(pool, 768)).toBeNull()
    expect(client.query).not.toHaveBeenCalled()
  })

  it('does nothing when the column does not exist yet', async () => {
    const { pool } = fakePool(undefined)
    expect(await alignEmbeddingDimensions(pool, 768)).toBeNull()
  })

  it('rebuilds the column and index in one transaction and reports the old size', async () => {
    const { pool, client, statements } = fakePool(1536)
    expect(await alignEmbeddingDimensions(pool, 768)).toBe(1536)
    expect(statements[0]).toBe('BEGIN')
    expect(statements.some((sql) => sql.includes('vector(768)'))).toBe(true)
    expect(statements.at(-1)).toBe('COMMIT')
    expect(client.release).toHaveBeenCalled()
  })

  it('rolls back and rethrows when a statement fails', async () => {
    const { pool, client, statements } = fakePool(1536)
    vi.mocked(client.query).mockImplementation(((sql: string) => {
      statements.push(sql)
      return sql.startsWith('ALTER') ? Promise.reject(new Error('boom')) : Promise.resolve({})
    }) as never)
    await expect(alignEmbeddingDimensions(pool, 768)).rejects.toThrow('boom')
    expect(statements).toContain('ROLLBACK')
    expect(client.release).toHaveBeenCalled()
  })
})
