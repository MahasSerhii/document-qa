const LOOPBACK_HOSTS = ['localhost', '127.0.0.1']

export const allowedOrigins = (webOrigin: string, allowLoopbackTwin: boolean): string[] => {
  if (!allowLoopbackTwin) return [webOrigin]
  const url = new URL(webOrigin)
  if (!LOOPBACK_HOSTS.includes(url.hostname)) return [webOrigin]
  return LOOPBACK_HOSTS.map((host) => {
    const twin = new URL(webOrigin)
    twin.hostname = host
    return twin.origin
  })
}
