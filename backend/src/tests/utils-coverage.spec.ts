import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const UTILS = join(__dirname, '..', 'utils')
const SPEC_SUFFIX = '.spec.ts'

describe('utils coverage', () => {
  it('has a spec that imports every util', () => {
    const specs = readdirSync(__dirname)
      .filter((file) => file.endsWith(SPEC_SUFFIX) && file !== `utils-coverage${SPEC_SUFFIX}`)
      .map((file) => readFileSync(join(__dirname, file), 'utf8'))
    const missing = readdirSync(UTILS)
      .filter((file) => file.endsWith('.ts'))
      .map((file) => file.replace(/\.ts$/, ''))
      .filter((name) => !specs.some((source) => source.includes(`utils/${name}'`)))
    expect(missing).toEqual([])
  })
})
