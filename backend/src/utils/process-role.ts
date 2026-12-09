export const PROCESS_ROLE_ENV = 'DOCUMENT_QA_PROCESS'
export const WORKER_ROLE = 'worker'

export const isWorkerProcess = (environment: NodeJS.ProcessEnv = process.env): boolean =>
  environment[PROCESS_ROLE_ENV] === WORKER_ROLE
