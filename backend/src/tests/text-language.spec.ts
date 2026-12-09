import { buildKeywordQuery, buildPrefixTsQuery } from '../utils/tsquery.util'
import { detectTextSearchConfig, TextSearchConfig } from '../utils/text-language'

describe('detectTextSearchConfig', () => {
  it('picks English for English text', () => {
    expect(
      detectTextSearchConfig(
        'The backups are stored in the cloud and the retention period is 30 days for this plan.',
      ),
    ).toBe(TextSearchConfig.English)
  })

  it('picks German for German text', () => {
    expect(
      detectTextSearchConfig(
        'Die Sicherungen werden in der Cloud gespeichert und die Aufbewahrung ist nicht länger als dreißig Tage.',
      ),
    ).toBe(TextSearchConfig.German)
  })

  it('uses the plain config for Czech, which Postgres has no dictionary for', () => {
    expect(
      detectTextSearchConfig(
        'Zálohy se ukládají na server a doba uchování je třicet dní, který plán je pro firmy.',
      ),
    ).toBe(TextSearchConfig.Simple)
  })

  it('uses the plain config for Ukrainian and other Cyrillic text', () => {
    expect(
      detectTextSearchConfig('Резервні копії зберігаються на сервері протягом тридцяти днів.'),
    ).toBe(TextSearchConfig.Simple)
  })

  it('falls back to the plain config for unknown languages and empty text', () => {
    expect(detectTextSearchConfig('Les sauvegardes sont conservées trente jours.')).toBe(
      TextSearchConfig.Simple,
    )
    expect(detectTextSearchConfig('')).toBe(TextSearchConfig.Simple)
    expect(detectTextSearchConfig('12345 67890')).toBe(TextSearchConfig.Simple)
  })
})

describe('prefix queries for languages without stemming', () => {
  it('cuts the ending of long Czech words so inflected forms still match', () => {
    expect(buildPrefixTsQuery('faktury splatnost')).toBe('faktur:* | splatn:*')
  })

  it('keeps short words whole and builds both queries together', () => {
    expect(buildPrefixTsQuery('cena plánu')).toBe('cena | plán:*')
    expect(buildKeywordQuery('cena plánu')).toEqual({
      stemmed: 'cena | plánu',
      prefix: 'cena | plán:*',
    })
  })
})
