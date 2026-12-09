import { Inject, Injectable } from '@nestjs/common'
import { RetrievalMode } from '../constants/api.enums'

import { APP_CONFIG } from '../config/config'
import type { AppConfig } from '../config/env.schema'
import { maskPii } from '../utils/pii-masker'
import { LlmService } from './llm.service'

import { fuseRankings } from '../utils/rrf'
import { RetrievalRepository } from '../repositories/retrieval.repository'
import type { Candidate, RetrievalResult } from '../models/retrieval.models'
import { buildKeywordQuery } from '../utils/tsquery.util'

const CANDIDATE_MULTIPLIER = 3

@Injectable()
export class RetrievalService {
  constructor(
    private readonly repository: RetrievalRepository,
    private readonly llm: LlmService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async retrieve(question: string, mode: RetrievalMode, ownerId: string): Promise<RetrievalResult> {
    const topK = this.config.RETRIEVAL_TOP_K
    const pool = topK * CANDIDATE_MULTIPLIER
    const needsVector = mode !== RetrievalMode.Keyword
    const needsKeyword = mode !== RetrievalMode.Vector

    const embedding = needsVector ? await this.llm.embed([this.maskForModel(question)]) : null
    const vectorHits = embedding?.value[0]
      ? await this.repository.searchVector(embedding.value[0], pool, ownerId)
      : []
    const keywordHits = needsKeyword
      ? await this.repository.searchKeyword(buildKeywordQuery(question), pool, ownerId)
      : []

    const candidates = fuseRankings([vectorHits, keywordHits], topK)
    return {
      candidates,
      topRelevance: this.topRelevance(candidates),
      embeddingTokens: embedding?.usage.tokensIn ?? 0,
      embeddingCostUsd: embedding?.costUsd ?? 0,
    }
  }

  private topRelevance(candidates: Candidate[]): number {
    return candidates.reduce((best, candidate) => {
      const vector =
        (candidate.vectorScore ?? 0) >= this.config.MIN_RETRIEVAL_SCORE
          ? (candidate.vectorScore ?? 0)
          : 0
      const keyword = (candidate.keywordScore ?? 0) >= this.config.MIN_KEYWORD_SCORE ? 1 : 0
      return Math.max(best, vector, keyword)
    }, 0)
  }

  private maskForModel(text: string): string {
    return this.config.PII_MASKING_ENABLED ? maskPii(text).text : text
  }
}
