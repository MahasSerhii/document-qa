import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { vector } from '@electric-sql/pglite-pgvector'

import type { SqlParam } from '../models/json.types'
import type { PgService } from '../services/pg.service'

const DEFAULT_DIMENSIONS = 3

export interface TestDatabase {
  db: PGlite
  pg: PgService
}

export const createTestDatabase = async (
  dimensions = DEFAULT_DIMENSIONS,
): Promise<TestDatabase> => {
  const db = new PGlite({ extensions: { vector, pgcrypto } })
  const schema = readFileSync(join(__dirname, '..', '..', 'schema.sql'), 'utf8').replaceAll(
    '{{EMBEDDING_DIMENSIONS}}',
    String(dimensions),
  )
  await db.exec(schema)
  const query = async (sql: string, params: SqlParam[] = []) => (await db.query(sql, params)).rows
  const pg = {
    query,
    queryOne: async (sql: string, params: SqlParam[] = []) => (await query(sql, params))[0] ?? null,
  } as unknown as PgService
  return { db, pg }
}
