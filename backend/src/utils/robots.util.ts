const WILDCARD_AGENT = '*'
const ESCAPED_END_ANCHOR = '\\$'

enum RobotsField {
  UserAgent = 'user-agent',
  Allow = 'allow',
  Disallow = 'disallow',
}

interface Rule {
  allow: boolean
  path: string
}

interface Group {
  agents: string[]
  rules: Rule[]
}

interface RobotsLine {
  field: string
  value: string
}

const parseLine = (rawLine: string): RobotsLine | null => {
  const line = rawLine.split('#')[0]?.trim() ?? ''
  const separator = line.indexOf(':')
  if (separator < 0) return null
  return {
    field: line.slice(0, separator).trim().toLowerCase(),
    value: line.slice(separator + 1).trim(),
  }
}

const addAgent = (groups: Group[], agent: string, continuesGroup: boolean): void => {
  const current = groups[groups.length - 1]
  if (continuesGroup && current) current.agents.push(agent)
  else groups.push({ agents: [agent], rules: [] })
}

const addRule = (groups: Group[], { field, value }: RobotsLine): void => {
  const isRule = field === RobotsField.Allow || field === RobotsField.Disallow
  if (isRule && value) {
    groups[groups.length - 1]?.rules.push({ allow: field === RobotsField.Allow, path: value })
  }
}

const parseGroups = (robotsTxt: string): Group[] => {
  const groups: Group[] = []
  let previousWasAgent = false
  for (const rawLine of robotsTxt.split('\n')) {
    const line = parseLine(rawLine)
    if (!line) continue
    const isAgent = line.field === RobotsField.UserAgent
    if (isAgent) addAgent(groups, line.value.toLowerCase(), previousWasAgent)
    else addRule(groups, line)
    previousWasAgent = isAgent
  }
  return groups
}

const parseRules = (robotsTxt: string, agent: string): Rule[] => {
  const groups = parseGroups(robotsTxt)
  const specific = groups.find((group) => group.agents.includes(agent.toLowerCase()))
  const fallback = groups.find((group) => group.agents.includes(WILDCARD_AGENT))
  return (specific ?? fallback)?.rules ?? []
}

const toPattern = (path: string): RegExp => {
  const escaped = path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  const anchored = escaped.endsWith(ESCAPED_END_ANCHOR)
    ? `${escaped.slice(0, -ESCAPED_END_ANCHOR.length)}$`
    : escaped
  return new RegExp(`^${anchored}`)
}

const isBetter = (rule: Rule, winner: Rule): boolean =>
  rule.path.length > winner.path.length || (rule.path.length === winner.path.length && rule.allow)

export const isAllowedByRobots = (robotsTxt: string, agent: string, path: string): boolean => {
  const matching = parseRules(robotsTxt, agent).filter((rule) => toPattern(rule.path).test(path))
  if (matching.length === 0) return true
  return matching.reduce((winner, rule) => (isBetter(rule, winner) ? rule : winner)).allow
}
