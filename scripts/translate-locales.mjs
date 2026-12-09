import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const I18N_DIR = join(ROOT, 'shared', 'src', 'i18n')
const LANGUAGES = { uk: 'Ukrainian', cs: 'Czech', de: 'German' }
const SOURCE_LOCALE = 'en'
const OFFLINE_PROVIDER = 'fake'
const DEFAULT_BASE_URL = 'https://api.openai.com/v1'
const BATCH_SIZE = 40
const MAX_ATTEMPTS = 3
const FORCE_FLAG = '--force'
const KEYS_FLAG = '--keys='
const PLACEHOLDER = /\{\w+\}/g
const JSON_BLOCK = /\{[\s\S]*\}/

const fail = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const placeholdersOf = (text) => (text.match(PLACEHOLDER) ?? []).sort().join(',')

const loadMessages = async (locale) =>
  (await import(pathToFileURL(join(I18N_DIR, `${locale}.ts`)).href))[locale]

const settings = () => {
  process.loadEnvFile(join(ROOT, '.env'))
  const { LLM_PROVIDER, LLM_API_KEY, LLM_BASE_URL, LLM_CHAT_MODEL } = process.env
  if (!LLM_PROVIDER || LLM_PROVIDER === OFFLINE_PROVIDER) {
    fail(
      'Set LLM_PROVIDER to ollama or openai in .env (npm run env:use -- ollama), the fake provider cannot translate.',
    )
  }
  return {
    url: `${(LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '')}/chat/completions`,
    apiKey: LLM_API_KEY || LLM_PROVIDER,
    model: LLM_CHAT_MODEL,
  }
}

const askModel = async (config, language, batch) => {
  const response = await fetch(config.url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      messages: [
        {
          role: 'system',
          content: `You translate user interface texts of a document question-answering app from English to ${language}. Reply with one JSON object that has exactly the same keys and only the translated texts as values. Keep every {placeholder} unchanged, keep URLs, file formats and product names, and keep the tone short and neutral.`,
        },
        { role: 'user', content: JSON.stringify(batch) },
      ],
    }),
  })
  if (!response.ok) fail(`The model returned HTTP ${response.status}: ${await response.text()}`)
  const text = (await response.json()).choices[0].message.content
  return JSON.parse(text.match(JSON_BLOCK)[0])
}

const isValid = (source, translated) =>
  typeof translated === 'string' &&
  translated.trim() !== '' &&
  placeholdersOf(translated) === placeholdersOf(source)

const translateBatch = async (config, language, source) => {
  const done = {}
  let pending = Object.keys(source)
  for (let attempt = 1; attempt <= MAX_ATTEMPTS && pending.length > 0; attempt += 1) {
    const reply = await askModel(
      config,
      language,
      Object.fromEntries(pending.map((key) => [key, source[key]])),
    ).catch(() => ({}))
    pending
      .filter((key) => isValid(source[key], reply[key]))
      .forEach((key) => (done[key] = reply[key]))
    pending = pending.filter((key) => !(key in done))
  }
  if (pending.length > 0) fail(`Could not translate: ${pending.join(', ')}`)
  return done
}

const serialize = (locale, messages) =>
  `import type { MessageKey } from './en'\n\nexport const ${locale}: Record<MessageKey, string> = {\n${Object.entries(
    messages,
  )
    .map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`)
    .join('\n')}\n}\n`

const translateLocale = async (config, locale, english, args) => {
  const existing = await loadMessages(locale)
  const only = args
    .find((arg) => arg.startsWith(KEYS_FLAG))
    ?.slice(KEYS_FLAG.length)
    .split(',')
  const missing = Object.keys(english).filter((key) =>
    only ? only.includes(key) : args.includes(FORCE_FLAG) || !existing[key],
  )
  const source = Object.fromEntries(missing.map((key) => [key, english[key]]))
  const translated = {}
  for (let start = 0; start < missing.length; start += BATCH_SIZE) {
    const batch = Object.fromEntries(Object.entries(source).slice(start, start + BATCH_SIZE))
    Object.assign(translated, await translateBatch(config, LANGUAGES[locale], batch))
  }
  const merged = Object.fromEntries(
    Object.keys(english).map((key) => [key, translated[key] ?? existing[key]]),
  )
  const file = join(I18N_DIR, `${locale}.ts`)
  writeFileSync(file, serialize(locale, merged))
  execFileSync('npx', ['prettier', '--write', file], { cwd: ROOT, stdio: 'ignore' })
  process.stdout.write(`${locale}: ${missing.length} text(s) translated\n`)
}

const args = process.argv.slice(2)
const requested = args.filter((arg) => !arg.startsWith('--'))
const targets = requested.length > 0 ? requested : Object.keys(LANGUAGES)
const unknown = targets.filter((locale) => !(locale in LANGUAGES))
if (unknown.length > 0)
  fail(`Unknown locale: ${unknown.join(', ')}. Use ${Object.keys(LANGUAGES).join(', ')}.`)

const english = await loadMessages(SOURCE_LOCALE)
const config = settings()
for (const locale of targets) await translateLocale(config, locale, english, args)
