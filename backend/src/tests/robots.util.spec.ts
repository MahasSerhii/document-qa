import { isAllowedByRobots } from '../utils/robots.util'

const ROBOTS = `User-agent: *\nDisallow: /private\nAllow: /private/open\n\nUser-agent: documentqabot\nDisallow: /blocked$\n`

describe('isAllowedByRobots', () => {
  it('allows everything when no rules match', () => {
    expect(isAllowedByRobots('', 'documentqabot', '/anything')).toBe(true)
  })

  it('applies the wildcard group and the longest match', () => {
    expect(
      isAllowedByRobots(ROBOTS.split('User-agent: documentqabot')[0] ?? '', 'other', '/private/x'),
    ).toBe(false)
    expect(
      isAllowedByRobots(
        ROBOTS.split('User-agent: documentqabot')[0] ?? '',
        'other',
        '/private/open/x',
      ),
    ).toBe(true)
  })

  it('prefers the group naming the bot and supports $ anchors', () => {
    expect(isAllowedByRobots(ROBOTS, 'documentqabot', '/blocked')).toBe(false)
    expect(isAllowedByRobots(ROBOTS, 'documentqabot', '/blocked/more')).toBe(true)
    expect(isAllowedByRobots(ROBOTS, 'documentqabot', '/private')).toBe(true)
  })
})
