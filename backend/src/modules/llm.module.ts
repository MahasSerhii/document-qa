import { Global, Module } from '@nestjs/common'

import { APP_CONFIG } from '../config/config'
import { LlmProviderName } from '../config/env.schema'
import type { AppConfig } from '../config/env.schema'

import { FakeProvider } from '../providers/fake.provider'
import { LlmProvider } from '../models/llm.models'
import { LlmService } from '../services/llm.service'
import { ChatModelResolver } from '../services/chat-model.resolver'
import { ModelsController } from '../api/controllers/models.controller'
import { ModelListerService } from '../services/model-lister.service'
import { ModelsService } from '../services/models.service'
import { OllamaProvider } from '../providers/ollama.provider'
import { OpenAiProvider } from '../providers/openai.provider'
import { UsageRepository } from '../repositories/usage.repository'

const createProvider = (config: AppConfig): LlmProvider => {
  switch (config.LLM_PROVIDER) {
    case LlmProviderName.OpenAi:
      return new OpenAiProvider(config)
    case LlmProviderName.Ollama:
      return new OllamaProvider(config)
    case LlmProviderName.Fake:
      return new FakeProvider(config.LLM_EMBEDDING_DIMENSIONS)
  }
}

@Global()
@Module({
  controllers: [ModelsController],
  providers: [
    ChatModelResolver,
    ModelsService,
    ModelListerService,
    { provide: LlmProvider, useFactory: createProvider, inject: [APP_CONFIG] },
    UsageRepository,
    LlmService,
  ],
  exports: [LlmService, UsageRepository, ChatModelResolver],
})
export class LlmModule {}
