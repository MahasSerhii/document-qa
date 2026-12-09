import { IngestMode } from '../config/env.schema'

export const shouldPollQueue = (mode: IngestMode, workerProcess: boolean): boolean =>
  workerProcess || mode === IngestMode.Inline
