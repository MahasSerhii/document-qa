import {
  AnswerOutcome,
  DocumentSourceType,
  DocumentStatus,
  ErrorCode,
  LlmProviderId,
  RetrievalMode,
} from '../../constants/api.enums'
import { z } from 'zod'

export const DocumentStatusSchema = z.enum(DocumentStatus).meta({ id: 'DocumentStatus' })
export const DocumentSourceTypeSchema = z
  .enum(DocumentSourceType)
  .meta({ id: 'DocumentSourceType' })
export const AnswerOutcomeSchema = z.enum(AnswerOutcome).meta({ id: 'AnswerOutcome' })
export const RetrievalModeSchema = z.enum(RetrievalMode).meta({ id: 'RetrievalMode' })
export const LlmProviderIdSchema = z.enum(LlmProviderId).meta({ id: 'LlmProviderId' })
export const ErrorCodeSchema = z.enum(ErrorCode).meta({ id: 'ErrorCode' })
