import type { MessageKey } from '@locales'

export interface OllamaPlatform {
  title: MessageKey
  body: MessageKey
  commands: string[]
}

export const OLLAMA_DOWNLOAD_URL = 'https://ollama.com/download'

export const OLLAMA_PLATFORMS: OllamaPlatform[] = [
  {
    title: 'welcome.ollama.mac.title',
    body: 'welcome.ollama.mac.body',
    commands: ['brew install ollama', 'ollama serve'],
  },
  {
    title: 'welcome.ollama.windows.title',
    body: 'welcome.ollama.windows.body',
    commands: ['winget install Ollama.Ollama'],
  },
]

export const OLLAMA_PULL_COMMANDS = ['ollama pull bge-m3', 'ollama pull qwen2.5:7b']
export const OLLAMA_LIGHT_COMMAND = 'ollama pull qwen2.5:3b'
