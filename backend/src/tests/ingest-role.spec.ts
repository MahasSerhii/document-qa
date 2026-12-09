import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { EnvSchema, IngestMode } from '../config/env.schema'
import { shouldPollQueue } from '../utils/ingest-role'
import { PROCESS_ROLE_ENV, WORKER_ROLE, isWorkerProcess } from '../utils/process-role'

describe('shouldPollQueue', () => {
  it('lets the API process work the queue in inline mode', () => {
    expect(shouldPollQueue(IngestMode.Inline, false)).toBe(true)
  })

  it('keeps the API process out of the queue in separate mode', () => {
    expect(shouldPollQueue(IngestMode.Separate, false)).toBe(false)
  })

  it('always lets the worker process work the queue', () => {
    expect(shouldPollQueue(IngestMode.Separate, true)).toBe(true)
    expect(shouldPollQueue(IngestMode.Inline, true)).toBe(true)
  })
})

describe('isWorkerProcess', () => {
  it('is true only when the role variable says worker', () => {
    expect(isWorkerProcess({ [PROCESS_ROLE_ENV]: WORKER_ROLE })).toBe(true)
    expect(isWorkerProcess({})).toBe(false)
    expect(isWorkerProcess({ [PROCESS_ROLE_ENV]: 'api' })).toBe(false)
  })
})

describe('default ingest mode', () => {
  it('moves parsing and embedding out of the API process unless told otherwise', () => {
    const example = readFileSync(join(__dirname, '..', '..', '..', '.env.example'), 'utf8')
    expect(/^INGEST_MODE=(\S+)/m.exec(example)?.[1]).toBe(IngestMode.Separate)
    expect(EnvSchema.shape.INGEST_MODE.parse(undefined)).toBe(IngestMode.Separate)
  })
})
