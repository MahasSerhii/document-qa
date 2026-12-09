import { ONE_HOUR_MS, SECONDS_PER_HOUR, elapsedMs, nowMs } from '../utils/time.util'

describe('time.util', () => {
  afterEach(() => vi.useRealTimers())

  it('expresses one hour in milliseconds', () => {
    expect(ONE_HOUR_MS).toBe(SECONDS_PER_HOUR * 1000)
  })

  it('measures elapsed time against the clock', () => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    const started = nowMs()
    vi.setSystemTime(10_750)
    expect(elapsedMs(started)).toBe(750)
  })
})
