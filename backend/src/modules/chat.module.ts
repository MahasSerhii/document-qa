import { Module } from '@nestjs/common'

import { RetrievalModule } from './retrieval.module'

import { ChatHistoryService } from '../services/chat-history.service'
import { ChatController } from '../api/controllers/chat.controller'
import { ChatTurnsRepository } from '../repositories/chat-turns.repository'
import { ChatService } from '../services/chat.service'
import { QueriesController } from '../api/controllers/queries.controller'
import { QueriesRepository } from '../repositories/queries.repository'
import { QueriesService } from '../services/queries.service'

@Module({
  imports: [RetrievalModule],
  controllers: [ChatController, QueriesController],
  providers: [
    ChatService,
    ChatHistoryService,
    ChatTurnsRepository,
    QueriesRepository,
    QueriesService,
  ],
})
export class ChatModule {}
