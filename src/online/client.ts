import { apiURL, betaToken, forgetPass } from './access'
export type Gender = 'male' | 'female'
export type Session = { token: string; display: string; admin: boolean; gender: Gender }
export type Category = 'music' | 'memory'
export type Track = { id: number; title: string; author: string; category: Category; rights: string | null }

export let account: Session | undefined

const guestKey = 'campus-guest-gender'
let guestGender: Gender = 'male'
try {
  if (localStorage.getItem(guestKey) === 'female') guestGender = 'female'
} catch {
  // Storage can be unavailable in private browsing. Keep the in-memory choice.
}

export function playerGender(): Gender {
  return account ? (account.gender ?? 'male') : guestGender
}

export async function setPlayerGender(gender: Gender): Promise<boolean> {
  const current = account
  if (current) {
    const saved = await post('/profile/gender', { gender })
    if (current !== account || saved.gender !== gender) throw Error('保存失败，请重新登录后再试')
    current.gender = gender
    return true
  }
  guestGender = gender
  try {
    localStorage.setItem(guestKey, gender)
    return true
  } catch {
    return false
  }
}

function identify(session?: Session) {
  account = session
  document.getElementById('account')!.textContent = session?.display ?? '游客登录'
}

export function leaveBeta() {
  if (account && betaToken) void post('/logout', {}).catch(() => {})
  forgetPass()
  identify()
}

export function expireBeta(usedToken: string) {
  if (!usedToken || usedToken !== betaToken) return
  forgetPass()
  identify()
  window.dispatchEvent(new Event('campus-beta-expired'))
}

export function expireSession(session: Session) {
  if (session === account) identify()
}

async function request(path: string, options: RequestInit = {}) {
  const pass = betaToken
  if (!pass) throw Error('请从标题页进入内测版')
  const url = apiURL(path)
  const headers = new Headers(options.headers)
  headers.set('X-Campus-Beta', pass)
  if (account) headers.set('Authorization', 'Bearer ' + account.token)
  let response: Response
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(
        options.body instanceof ArrayBuffer || path.startsWith('/tracks/') ? 90000 : 15000
      ),
    })
  } catch {
    throw Error('暂时无法连接校友服务，请稍后重试')
  }
  if (pass !== betaToken) throw Error('内测会话已结束')
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    if (response.status === 403 && problem?.reason === 'beta') expireBeta(pass)
    if (response.status === 401 && pass === betaToken) identify()
    throw Error(problem?.error || '请求失败')
  }
  return response
}
async function post(path: string, values: object) {
  return (
    await request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    })
  ).json()
}
export async function signIn(data: FormData, mode: string) {
  identify(
    await post(mode === 'register' ? '/register' : '/login', {
      ...Object.fromEntries(data),
      admin: mode === 'admin',
    })
  )
}
export async function signOut() {
  await post('/logout', {})
  identify()
}
export async function list(pending = false): Promise<Track[]> {
  return (await request(pending ? '/pending' : '/tracks')).json()
}
export async function preview(id: number) {
  return (await request('/tracks/' + id)).blob()
}
export const review = (id: number, action: string, verified = false) =>
  post('/tracks/' + id, { action, verified })

// Decode locally to strip covers, tags and other streams before submitting.
export async function submit(data: FormData, category: Category) {
  const file = data.get('file')
  if (
    !(file instanceof File) ||
    !file.size ||
    file.size > 25 * 1024 * 1024 ||
    !file.type.startsWith('audio/')
  )
    throw Error('请选择 25 MB 以内的音频')
  const ctx = new OfflineAudioContext(1, 1, 24000)
  const decoded = await ctx.decodeAudioData(await file.arrayBuffer()).catch(() => {
    throw Error('浏览器无法解码该音频')
  })
  if (decoded.duration < 1 || decoded.duration > 360) throw Error('音频应为 1 秒到 6 分钟')
  const channels = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i))
  const samples = new ArrayBuffer(decoded.length * 2)
  const view = new DataView(samples)
  for (let i = 0; i < decoded.length; i++) {
    let sample = 0
    for (const channel of channels) sample += channel[i]
    view.setInt16(2 * i, Math.max(-1, Math.min(1, sample / channels.length)) * 32767, true)
  }
  const meta = {
    category,
    title: data.get('title'),
    rights: data.get('rights'),
    consent: data.has('consent'),
  }
  const header = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(meta))))
  await request('/tracks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'X-Track': header },
    body: samples,
  })
}
