// The public site stays offline unless the release explicitly opts in.
// Local test endpoints must never enable networking on Pages.
const officialGame =
  import.meta.env.PROD &&
  location.origin === 'https://thinkmaton.github.io' &&
  (location.pathname === '/Anime-Campus' || location.pathname.startsWith('/Anime-Campus/'))
const pagesAPI = import.meta.env.VITE_PAGES_ONLINE === 'true' ? 'https://shushengwuwu.cn/api' : ''
const endpoint = officialGame
  ? pagesAPI
  : import.meta.env.VITE_CAMPUS_API ||
    (import.meta.env.DEV && ['127.0.0.1', 'localhost'].includes(location.hostname)
      ? 'http://127.0.0.1:8787'
      : '')

export const pagesPaused = officialGame && !pagesAPI
export const hasService = !!endpoint
// The beta pass lives only in the current tab. It is independent of the
// account session and is never part of a URL, preferences or a save file.
export let betaToken = ''

export function apiURL(path: string) {
  if (!endpoint) throw Error('此版本未连接内测服务，请选择单机版')
  const url = new URL(endpoint + path)
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname))
    throw Error('校友服务需要 HTTPS')
  return url
}

export async function verifyCode(code: string, signal: AbortSignal) {
  const url = apiURL('/beta')
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  }).catch(() => {
    throw Error('暂时连不上内测服务，请稍后重试或先玩单机版')
  })
  const data = await response.json().catch(() => null)
  if (response.status === 403 && data?.reason === 'beta') throw Error('内测码未通过验证，请核对大小写后重试')
  if (!response.ok || !data?.token || typeof data.token !== 'string')
    throw Error(data?.error || '内测服务暂不可用，请稍后重试')
  signal.throwIfAborted()
  betaToken = data.token
}

export function forgetPass() {
  betaToken = ''
}
