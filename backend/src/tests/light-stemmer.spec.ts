import { lightStem } from '../utils/light-stemmer'

describe('lightStem', () => {
  it.each([
    ['faktury', 'faktur'],
    ['faktura', 'faktur'],
    ['splatnost', 'splatn'],
    ['splatná', 'splatn'],
    ['smlouvami', 'smlouv'],
    ['zaměstnanců', 'zaměstnanc'],
  ])('cuts Czech endings: %s -> %s', (word, stem) => {
    expect(lightStem(word)).toBe(stem)
  })

  it.each([
    ['рахунки', 'рахунк'],
    ['рахунок', 'рахуно'],
    ['договорами', 'договор'],
    ['оплатити', 'оплатит'],
    ['працівників', 'працівник'],
  ])('cuts Ukrainian endings: %s -> %s', (word, stem) => {
    expect(lightStem(word)).toBe(stem)
  })

  it('never leaves a stem shorter than four letters', () => {
    expect(lightStem('strom')).toBe('stro')
    expect(lightStem('dnů')).toBe('dnů')
    expect(lightStem('ПАРА')).toBe('пара')
  })

  it('removes one letter when no ending is known', () => {
    expect(lightStem('wxyzk')).toBe('wxyz')
  })
})
