import { Injectable } from '@nestjs/common'
import type { QueryDto } from '../api/responses/chat.response'

import { QueryNotFoundException } from '../exceptions'

import { QueriesRepository } from '../repositories/queries.repository'

@Injectable()
export class QueriesService {
  constructor(private readonly repository: QueriesRepository) {}

  async get(ownerId: string, id: string): Promise<QueryDto> {
    const query = await this.repository.findById(id, ownerId)
    if (!query) throw new QueryNotFoundException(id)
    return query
  }
}
