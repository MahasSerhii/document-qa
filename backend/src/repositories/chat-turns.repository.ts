import { Injectable } from '@nestjs/common'

import type { SessionTurn } from '../api/responses/chat.response'
import type { JsonValue } from '../models/json.types'
import { PgService } from '../services/pg.service'

@Injectable()
export class ChatTurnsRepository {
  constructor(private readonly db: PgService) {}

  async load(sessionId: string): Promise<JsonValue[]> {
    const rows = await this.db.query<{ turn: JsonValue }>(
      'SELECT turn FROM chat_turns WHERE session_id = $1 ORDER BY id',
      [sessionId],
    )
    return rows.map((row) => row.turn)
  }

  async append(sessionId: string, turn: SessionTurn, keep: number): Promise<void> {
    await this.db.query('INSERT INTO chat_turns (session_id, turn) VALUES ($1, $2::jsonb)', [
      sessionId,
      JSON.stringify(turn),
    ])
    await this.db.query(
      `DELETE FROM chat_turns WHERE id IN (
         SELECT id FROM chat_turns WHERE session_id = $1 ORDER BY id DESC OFFSET $2
       )`,
      [sessionId, keep],
    )
  }

  async dropLast(sessionId: string): Promise<void> {
    await this.db.query(
      'DELETE FROM chat_turns WHERE id = (SELECT max(id) FROM chat_turns WHERE session_id = $1)',
      [sessionId],
    )
  }

  async clear(sessionId: string): Promise<void> {
    await this.db.query('DELETE FROM chat_turns WHERE session_id = $1', [sessionId])
  }

  async removeIdle(idleSeconds: number): Promise<number> {
    const rows = await this.db.query<{ id: string }>(
      `DELETE FROM chat_turns WHERE session_id IN (
         SELECT session_id FROM chat_turns GROUP BY session_id
         HAVING max(created_at) < now() - make_interval(secs => $1)
       ) RETURNING id`,
      [idleSeconds],
    )
    return rows.length
  }
}
