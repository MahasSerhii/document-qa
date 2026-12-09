import { Injectable } from '@nestjs/common'
import { AnswerOutcome } from '../constants/api.enums'
import { ChatRole } from '../constants/enums.constants'
import { HISTORY_MAX_TURNS } from '../constants/chat.constants'
import type { ChatMessage } from '../models/chat.models'
import { SessionTurnSchema } from '../api/responses/chat.response'
import type { SessionTurn } from '../api/responses/chat.response'

import { AppLogger } from './app-logger.service'
import { ChatTurnsRepository } from '../repositories/chat-turns.repository'

export const toMessages = (turns: SessionTurn[]): ChatMessage[] =>
  turns.flatMap<ChatMessage>((turn) => [
    { role: ChatRole.User, content: turn.question },
    ...(turn.outcome === AnswerOutcome.Answered
      ? [{ role: ChatRole.Assistant, content: turn.answer }]
      : []),
  ])

@Injectable()
export class ChatHistoryService {
  constructor(
    private readonly turns: ChatTurnsRepository,
    private readonly logger: AppLogger,
  ) {}

  async load(sessionId: string): Promise<SessionTurn[]> {
    return this.guarded('load', [], async () => {
      const rows = await this.turns.load(sessionId)
      return rows.flatMap((item) => {
        const parsed = SessionTurnSchema.safeParse(item)
        return parsed.success ? [parsed.data] : []
      })
    })
  }

  async append(sessionId: string, turn: SessionTurn): Promise<void> {
    await this.guarded('append', undefined, () =>
      this.turns.append(sessionId, turn, HISTORY_MAX_TURNS),
    )
  }

  async dropLast(sessionId: string): Promise<void> {
    await this.guarded('drop', undefined, () => this.turns.dropLast(sessionId))
  }

  async clear(sessionId: string): Promise<void> {
    await this.guarded('clear', undefined, () => this.turns.clear(sessionId))
  }

  private async guarded<T>(action: string, fallback: T, run: () => Promise<T>): Promise<T> {
    try {
      return await run()
    } catch (error) {
      this.logger.error(
        `Chat history ${action} failed: ${error instanceof Error ? error.message : 'unknown error'}`,
      )
      return fallback
    }
  }
}
