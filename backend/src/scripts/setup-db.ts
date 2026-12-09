import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { Pool } from 'pg'

import { loadConfig } from '../config/config'
import { alignEmbeddingDimensions } from '../utils/embedding-dimensions'

const SCHEMA_FILE = join(__dirname, '..', '..', 'schema.sql')
const DIMENSIONS_PLACEHOLDER = '{{EMBEDDING_DIMENSIONS}}'
const RESET_FLAG = '--reset'
const RESET_SQL = 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'

const run = async (): Promise<void> => {
  const config = loadConfig()
  const pool = new Pool({ connectionString: config.DATABASE_URL })
  if (process.argv.includes(RESET_FLAG)) {
    await pool.query(RESET_SQL)
    process.stdout.write('database emptied\n')
  }
  const sql = readFileSync(SCHEMA_FILE, 'utf8').replaceAll(
    DIMENSIONS_PLACEHOLDER,
    String(config.LLM_EMBEDDING_DIMENSIONS),
  )
  await pool.query(sql)
  process.stdout.write('schema ready\n')
  const previous = await alignEmbeddingDimensions(pool, config.LLM_EMBEDDING_DIMENSIONS)
  if (previous !== null) {
    process.stdout.write(
      `embedding size changed ${previous} -> ${config.LLM_EMBEDDING_DIMENSIONS}: indexed documents were removed, upload them again\n`,
    )
  }
  await pool.end()
}

run().catch((error: Error) => {
  process.stderr.write(`${error.message}\n`)
  process.exit(1)
})
