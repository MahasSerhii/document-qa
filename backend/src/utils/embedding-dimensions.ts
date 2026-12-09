import type { Pool } from 'pg'

export const alignEmbeddingDimensions = async (
  pool: Pool,
  dimensions: number,
): Promise<number | null> => {
  const { rows } = await pool.query<{ size: number }>(
    `SELECT a.atttypmod AS size FROM pg_attribute a
     WHERE a.attrelid = 'chunks'::regclass AND a.attname = 'embedding'`,
  )
  const current = rows[0]?.size
  if (current === undefined || current === dimensions) return null
  const size = Math.trunc(dimensions)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('DELETE FROM documents')
    await client.query('DROP INDEX IF EXISTS chunks_embedding_idx')
    // @std-exception BE-03 — DDL cannot take parameters; `size` is an integer from the validated env schema
    await client.query(`ALTER TABLE chunks ALTER COLUMN embedding TYPE vector(${size})`)
    await client.query(
      'CREATE INDEX chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops)',
    )
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
  return current
}
