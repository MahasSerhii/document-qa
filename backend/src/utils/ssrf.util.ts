import { isIP } from 'node:net'

const IPV4_FAMILY = 4
const IPV6_FAMILY = 6

const IPV4_PRIVATE_CIDRS = [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.2.0/24',
  '192.168.0.0/16',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '224.0.0.0/3',
]

const IPV4_OCTETS = 4
const BITS_PER_OCTET = 8
const MAPPED_IPV4_PREFIX = '::ffff:'

const BLOCKED_IPV6_PREFIXES = [
  'fc',
  'fd',
  'ff',
  '64:ff9b:',
  '2002:',
  '2001:db8:',
  '2001:0:',
  '2001::',
]
const LINK_LOCAL_IPV6 = /^fe[89ab]/

const IPV4_BITS = IPV4_OCTETS * BITS_PER_OCTET

const ipv4ToNumber = (address: string): number =>
  address.split('.').reduce((total, octet) => total * 2 ** BITS_PER_OCTET + Number(octet), 0)

const cidrToRange = (cidr: string): [number, number] => {
  const [base = '', bits = '0'] = cidr.split('/')
  const size = 2 ** (IPV4_BITS - Number(bits))
  const start = ipv4ToNumber(base)
  return [start, start + size - 1]
}

const IPV4_PRIVATE_RANGES = IPV4_PRIVATE_CIDRS.map(cidrToRange)

const isPrivateIpv4 = (address: string): boolean => {
  if (address.split('.').length !== IPV4_OCTETS) return true
  const value = ipv4ToNumber(address)
  return IPV4_PRIVATE_RANGES.some(([start, end]) => value >= start && value <= end)
}

const isPrivateIpv6 = (address: string): boolean => {
  const lower = address.toLowerCase()
  if (lower === '::' || lower === '::1') return true
  if (lower.startsWith(MAPPED_IPV4_PREFIX))
    return isPrivateIpv4(lower.slice(MAPPED_IPV4_PREFIX.length))
  return (
    LINK_LOCAL_IPV6.test(lower) || BLOCKED_IPV6_PREFIXES.some((prefix) => lower.startsWith(prefix))
  )
}

export const isPrivateAddress = (address: string): boolean => {
  const family = isIP(address)
  if (family === IPV4_FAMILY) return isPrivateIpv4(address)
  if (family === IPV6_FAMILY) return isPrivateIpv6(address)
  return true
}
