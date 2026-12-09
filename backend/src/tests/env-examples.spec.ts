import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { EnvSchema } from '../config/env.schema'

const ROOT = join(__dirname, '..', '..', '..')
const OVERRIDES_SUFFIX = '.overrides.env'
const VARIABLE = /^([A-Z][A-Z0-9_]*)=(.*)$/
const OUTSIDE_SCHEMA = new Set(['NEXT_PUBLIC_API_URL', 'POSTGRES_PORT', 'PARSER_PORT'])
const OFFLINE_PRESET = 'fake'

const presets = [
  OFFLINE_PRESET,
  ...readdirSync(join(ROOT, 'env'))
    .filter((name) => name.endsWith(OVERRIDES_SUFFIX))
    .map((name) => name.slice(0, -OVERRIDES_SUFFIX.length)),
]

const parse = (text: string): Record<string, string> =>
  Object.fromEntries(
    text.split('\n').flatMap((line) => {
      const match = VARIABLE.exec(line)
      return match?.[1] !== undefined ? [[match[1], match[2] ?? '']] : []
    }),
  )

const generate = (preset: string): string => {
  const out = join(mkdtempSync(join(tmpdir(), 'env-preset-')), '.env')
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'use-env.mjs'), preset, '--out', out])
  return readFileSync(out, 'utf8')
}

describe('env presets', () => {
  it('finds the offline, ollama and openai presets', () => {
    expect(presets).toEqual(expect.arrayContaining([OFFLINE_PRESET, 'ollama', 'openai']))
  })

  it.each(presets)('the %s preset makes a complete, valid configuration', (preset) => {
    const values = parse(generate(preset))
    expect(EnvSchema.safeParse(values).error?.issues ?? []).toEqual([])
    const missing = Object.keys(EnvSchema.shape).filter((key) => !(key in values))
    expect(missing.filter((key) => !OUTSIDE_SCHEMA.has(key))).toEqual([])
  })

  it('the offline preset equals .env.example', () => {
    expect(parse(generate(OFFLINE_PRESET))).toEqual(
      parse(readFileSync(join(ROOT, '.env.example'), 'utf8')),
    )
  })

  it('every variable in .env.example has a comment line above it', () => {
    const lines = readFileSync(join(ROOT, '.env.example'), 'utf8').split('\n')
    const undocumented = lines.flatMap((line, index) =>
      VARIABLE.test(line) && !(lines[index - 1] ?? '').startsWith('#') ? [line] : [],
    )
    expect(undocumented).toEqual([])
  })

  it('presets override only variables that exist in .env.example', () => {
    const base = parse(readFileSync(join(ROOT, '.env.example'), 'utf8'))
    for (const preset of presets.filter((name) => name !== OFFLINE_PRESET)) {
      const overrides = parse(
        readFileSync(join(ROOT, 'env', `${preset}${OVERRIDES_SUFFIX}`), 'utf8'),
      )
      expect(Object.keys(overrides).filter((key) => !(key in base))).toEqual([])
    }
  })
})
