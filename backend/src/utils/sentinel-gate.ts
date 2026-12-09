export class SentinelGate {
  private buffer = ''
  private decided = false

  constructor(private readonly sentinel: string) {}

  push(piece: string): string {
    if (this.decided) return piece
    this.buffer += piece
    const candidate = this.buffer.trimStart()
    if (candidate.length < this.sentinel.length && this.sentinel.startsWith(candidate)) return ''
    this.decided = true
    if (candidate.startsWith(this.sentinel)) return ''
    return this.buffer
  }

  finish(): { remaining: string; isSentinel: boolean } {
    if (this.decided)
      return { remaining: '', isSentinel: this.buffer.trimStart().startsWith(this.sentinel) }
    const isSentinel = this.buffer.trim() === this.sentinel
    return { remaining: isSentinel ? '' : this.buffer, isSentinel }
  }
}
