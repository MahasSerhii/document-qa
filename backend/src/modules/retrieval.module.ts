import { Module } from '@nestjs/common'

import { RetrievalRepository } from '../repositories/retrieval.repository'
import { RetrievalService } from '../services/retrieval.service'

@Module({ providers: [RetrievalRepository, RetrievalService], exports: [RetrievalService] })
export class RetrievalModule {}
