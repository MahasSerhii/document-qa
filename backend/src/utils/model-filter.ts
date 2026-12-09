const CHAT_PREFIX = /^(gpt-|chatgpt-|o\d)/
const NOT_FOR_CHAT =
  /(embedding|tts|whisper|transcribe|audio|realtime|image|moderation|search|instruct|davinci|babbage)/

export const isChatModelId = (id: string): boolean => CHAT_PREFIX.test(id) && !NOT_FOR_CHAT.test(id)
