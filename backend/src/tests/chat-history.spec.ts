import { AnswerOutcome } from '../constants/api.enums'
import { ChatRole } from '../constants/enums.constants'
import { HISTORY_MAX_TURNS } from '../constants/chat.constants'
import { type SessionTurn } from '../api/responses/chat.response'

import type { AppLogger } from '../services/app-logger.service'
import type { PGlite } from '@electric-sql/pglite'
import { ChatTurnsRepository } from '../repositories/chat-turns.repository'
import { SECONDS_PER_HOUR } from '../utils/time.util'
import { createTestDatabase } from './pglite.helper'

import { ChatHistoryService, toMessages } from '../services/chat-history.service'

const turn = (question: string, outcome = AnswerOutcome.Answered): SessionTurn => ({
  question,
  answer: `answer to ${question}`,
  outcome,
  citations: [],
})

let db: PGlite
let turns: ChatTurnsRepository

beforeAll(async () => {
  const database = await createTestDatabase()
  db = database.db
  turns = new ChatTurnsRepository(database.pg)
})

afterAll(async () => {
  await db.close()
})

beforeEach(async () => {
  await db.exec('DELETE FROM chat_turns')
})

const build = (repository: ChatTurnsRepository = turns) => {
  const logger = { error: vi.fn() }
  const service = new ChatHistoryService(repository, logger as unknown as AppLogger)
  return { service, logger }
}

describe('ChatHistoryService', () => {
  it('keeps turns per session, oldest first', async () => {
    const { service } = build()
    await service.append('a', turn('one'))
    await service.append('a', turn('two'))
    await service.append('b', turn('other'))
    expect((await service.load('a')).map((item) => item.question)).toEqual(['one', 'two'])
    expect((await service.load('b')).map((item) => item.question)).toEqual(['other'])
  })

  it('keeps only the newest turns', async () => {
    const { service } = build()
    for (let index = 0; index < HISTORY_MAX_TURNS + 5; index++)
      await service.append('a', turn(`q${index}`))
    const kept = await service.load('a')
    expect(kept).toHaveLength(HISTORY_MAX_TURNS)
    expect(kept.at(-1)?.question).toBe(`q${HISTORY_MAX_TURNS + 4}`)
  })

  it('drops the newest turn and clears a session', async () => {
    const { service } = build()
    await service.append('a', turn('one'))
    await service.append('a', turn('two'))
    await service.dropLast('a')
    expect((await service.load('a')).map((item) => item.question)).toEqual(['one'])
    await service.clear('a')
    expect(await service.load('a')).toEqual([])
  })

  it('removes only sessions whose last message is older than the limit', async () => {
    const { service } = build()
    await service.append('old', turn('one'))
    await service.append('fresh', turn('two'))
    await db.query(
      "UPDATE chat_turns SET created_at = now() - interval '2 hours' WHERE session_id = 'old'",
    )
    expect(await turns.removeIdle(SECONDS_PER_HOUR)).toBe(1)
    expect(await service.load('old')).toEqual([])
    expect(await service.load('fresh')).toHaveLength(1)
  })

  it('never breaks the chat when the database fails', async () => {
    const broken = {
      load: async () => Promise.reject(new Error('db down')),
      append: async () => Promise.reject(new Error('db down')),
    } as unknown as ChatTurnsRepository
    const { service, logger } = build(broken)
    expect(await service.load('a')).toEqual([])
    await expect(service.append('a', turn('one'))).resolves.toBeUndefined()
    expect(logger.error).toHaveBeenCalledTimes(2)
  })
})

describe('toMessages', () => {
  it('gives the model questions and answers, and only the question of a refused turn', () => {
    expect(toMessages([turn('one'), turn('two', AnswerOutcome.Refused)])).toEqual([
      { role: ChatRole.User, content: 'one' },
      { role: ChatRole.Assistant, content: 'answer to one' },
      { role: ChatRole.User, content: 'two' },
    ])
  })
})
