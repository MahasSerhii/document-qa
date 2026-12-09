import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const watch = process.argv.includes('--watch')
const backend = fileURLToPath(new URL('../backend/', import.meta.url))
const programs = ['main.js', 'worker.js']

let stopping = false

const children = programs.map((program) =>
  spawn(process.execPath, [...(watch ? ['--watch'] : []), `dist/${program}`], {
    cwd: backend,
    stdio: 'inherit',
  }),
)

const stop = (signal) => {
  stopping = true
  for (const child of children) child.kill(signal)
}

process.on('SIGINT', () => stop('SIGINT'))
process.on('SIGTERM', () => stop('SIGTERM'))

for (const child of children) {
  child.on('exit', (code) => {
    if (stopping) return
    process.exitCode = code ?? 1
    stop('SIGTERM')
  })
}
