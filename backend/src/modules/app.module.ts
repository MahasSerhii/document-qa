import { Module } from '@nestjs/common'
import { ScheduleModule } from '@nestjs/schedule'

import { ChatModule } from './chat.module'
import { CommonModule } from './common.module'
import { ConfigModule } from './config.module'
import { DatabaseModule } from './database.module'
import { DocumentsModule } from './documents.module'
import { HealthModule } from './health.module'
import { LlmModule } from './llm.module'
import { VoiceModule } from './voice.module'

@Module({
  imports: [
    ConfigModule,
    CommonModule,
    DatabaseModule,
    LlmModule,
    ScheduleModule.forRoot(),
    DocumentsModule,
    ChatModule,
    VoiceModule,
    HealthModule,
  ],
})
export class AppModule {}
