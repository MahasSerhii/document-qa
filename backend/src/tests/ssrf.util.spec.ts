import { isPrivateAddress } from '../utils/ssrf.util'

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '169.254.169.254',
    '0.0.0.0',
    '100.64.0.1',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    'not-an-ip',
  ])('blocks %s', (address) => expect(isPrivateAddress(address)).toBe(true))

  it.each(['8.8.8.8', '93.184.216.34', '172.32.0.1', '2606:4700:4700::1111'])(
    'allows %s',
    (address) => expect(isPrivateAddress(address)).toBe(false),
  )
})

describe('isPrivateAddress (extra ranges)', () => {
  it.each([
    '192.0.0.1',
    '198.18.0.1',
    '203.0.113.5',
    '64:ff9b::7f00:1',
    '2002:7f00:1::1',
    '2001:db8::1',
  ])('blocks %s', (address) => expect(isPrivateAddress(address)).toBe(true))
})
