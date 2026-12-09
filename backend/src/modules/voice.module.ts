import { Module } from '@nestjs/common'

import { VoiceController } from '../api/controllers/voice.controller'
import { VoiceService } from '../services/voice.service'

@Module({ controllers: [VoiceController], providers: [VoiceService] })
export class VoiceModule {}
