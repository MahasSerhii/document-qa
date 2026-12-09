import { Tokenizer } from 'htmlparser2'

const SKIPPED_TAGS = new Set([
  'script',
  'style',
  'nav',
  'header',
  'footer',
  'aside',
  'noscript',
  'svg',
  'form',
  'template',
])
const MAIN_TAGS = new Set(['main', 'article'])
const BLOCK_TAGS = new Set([
  'p',
  'div',
  'section',
  'li',
  'ul',
  'ol',
  'br',
  'tr',
  'table',
  'blockquote',
  'pre',
])
const HEADING = /^h([1-6])$/
const TITLE_TAG = 'title'
const PARAGRAPH_BREAK = '\n\n'

export interface ExtractedHtml {
  title: string
  text: string
}

const tidy = (text: string): string =>
  text
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

export const extractMainText = (html: string): ExtractedHtml => {
  const whole: string[] = []
  const main: string[] = []
  let title = ''
  let current = ''
  let skipping: string | null = null
  let inTitle = false
  let mainName: string | null = null
  let mainDone = false
  let mainSeen = false

  const write = (piece: string): void => {
    if (skipping) return
    if (inTitle) {
      title += piece
      return
    }
    whole.push(piece)
    if (mainName) main.push(piece)
  }

  const breakFor = (name: string): string => {
    const heading = HEADING.exec(name)
    return heading ? `${PARAGRAPH_BREAK}${'#'.repeat(Number(heading[1]))} ` : PARAGRAPH_BREAK
  }

  const open = (name: string): void => {
    if (skipping) return
    if (SKIPPED_TAGS.has(name)) {
      skipping = name
      return
    }
    if (name === TITLE_TAG) inTitle = true
    if (MAIN_TAGS.has(name) && !mainSeen) {
      mainSeen = true
      mainName = name
    }
    if (HEADING.test(name) || BLOCK_TAGS.has(name)) write(breakFor(name))
  }

  const close = (name: string): void => {
    if (skipping) {
      if (skipping === name) skipping = null
      return
    }
    if (name === TITLE_TAG) inTitle = false
    if (HEADING.test(name) || BLOCK_TAGS.has(name)) write(PARAGRAPH_BREAK)
    if (mainName === name && !mainDone) {
      mainName = null
      mainDone = true
    }
  }

  const tokenizer = new Tokenizer(
    { xmlMode: false, decodeEntities: true },
    {
      onattribdata: () => undefined,
      onattribentity: () => undefined,
      onattribend: () => undefined,
      onattribname: () => undefined,
      oncdata: () => undefined,
      oncomment: () => undefined,
      ondeclaration: () => undefined,
      onprocessinginstruction: () => undefined,
      onend: () => undefined,
      onopentagname: (start, end) => {
        current = html.slice(start, end).toLowerCase()
        open(current)
      },
      onopentagend: () => undefined,
      onselfclosingtag: () => close(current),
      onclosetag: (start, end) => close(html.slice(start, end).toLowerCase()),
      ontext: (start, end) => write(html.slice(start, end)),
      ontextentity: (codePoint) => write(String.fromCodePoint(codePoint)),
    },
  )
  tokenizer.write(html)
  tokenizer.end()

  return { title: tidy(title), text: tidy((mainSeen ? main : whole).join('')) }
}
