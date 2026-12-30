import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { isIP } from 'node:net'
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { register, login, check, checkedGender, clean, display } from './accounts.mjs'
import { presence } from './presence.mjs'

const digest = (value) => createHash('sha256').update(value).digest()
const bytesPerSecond = 24000 * 2

// Fingerprint the four standalone sources once at startup. JSON pairs preserve
// filename and content boundaries independently of the install path and OS.
const files = ['accounts.mjs', 'api.mjs', 'main.mjs', 'presence.mjs']
const source = (name) => readFileSync(new URL(name, import.meta.url), 'utf8').replace(/\r\n?/g, '\n')
export const serverVersion = digest(JSON.stringify(files.map((name) => [name, source(name)]))).toString('hex')

function allowedOrigins(config) {
  const origins = new Set()
  for (const part of config.split(',')) {
    const value = part.trim()
    const url = URL.parse(value)
    if (
      !url ||
      !/^https?:\/\/[^\s/?#@*\\]+\/?$/i.test(value) ||
      (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    )
      throw Error('CAMPUS_ORIGIN 仅接受逗号分隔的页面源，非本机来源必须使用 HTTPS')
    origins.add(url.origin)
  }
  return origins
}

// The reverse proxy must replace X-Real-IP with its verified client address.
// Missing or malformed values retain the direct socket's rate-limit bucket.
export function clientAddress(req, trustLoopbackProxy = false) {
  const peer = req.socket.remoteAddress
  const real = req.headers['x-real-ip']
  if (
    trustLoopbackProxy === true &&
    (peer === '127.0.0.1' || peer === '::1' || peer === '::ffff:127.0.0.1') &&
    typeof real === 'string' &&
    !real.includes('%') &&
    isIP(real)
  )
    return real
  return peer
}

async function read(req, limit) {
  check(Number(req.headers['content-length'] ?? 0) <= limit, 413, '文件过大')
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    check(length <= limit, 413, '文件过大')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
function parse(text) {
  try {
    const body = JSON.parse(text)
    if (body && typeof body === 'object' && !Array.isArray(body)) return body
  } catch {}
  check(false, 400, '请求格式错误')
}

// Accept only bounded raw mono PCM. Never serve a client-supplied container,
// filename, MIME type, embedded cover image or metadata.
function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length)
  buf.write('RIFF')
  buf.writeUInt32LE(buf.length - 8, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(bytesPerSecond / 2, 24)
  buf.writeUInt32LE(bytesPerSecond, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(samples.length, 40)
  buf.set(samples, 44)
  return buf
}

export function api(db, origin, codeHash, trustLoopbackProxy = false) {
  const origins = allowedOrigins(origin)
  const expected =
    typeof codeHash === 'string' && /^[a-f0-9]{64}$/i.test(codeHash) ? Buffer.from(codeHash, 'hex') : null
  // Only digests of temporary access tokens survive the request. Restarting
  // the private service revokes them independently of alumni account sessions.
  const passes = new Map()
  const lifetime = 12 * 3600000
  const players = presence()
  let busy = 0,
    uploads = 0
  const attempts = new Map()
  function limit(key, max) {
    const now = Date.now()
    if (attempts.size > 1000) for (const [k, v] of attempts) if (v.until < now) attempts.delete(k)
    let record = attempts.get(key)
    if (!record || record.until < now) {
      record = { count: 0, until: now + 60000 }
      attempts.set(key, record)
    }
    check(++record.count <= max, 429, '操作频繁，请稍候再试')
  }
  const auth = db.prepare(`SELECT u.id,handle,year,classroom,name,admin,u.gender,s.expires FROM sessions s
    JOIN users u ON u.id=s.owner WHERE s.digest=? AND expires>?`)
  async function route(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Vary', 'Origin')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    const source = req.headers.origin
    if (source !== undefined) {
      check(origins.has(source), 403, '来源未获允许')
      res.setHeader('Access-Control-Allow-Origin', source)
    }
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type,X-Track,X-Campus-Beta')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    if (req.method === 'OPTIONS') return res.writeHead(204).end()
    const path = req.url
    const post = req.method === 'POST'
    const send = (value) => res.end(JSON.stringify(value))
    const address = clientAddress(req, trustLoopbackProxy)
    const json = async (maxBytes = 4096) => {
      check(req.headers['content-type'] === 'application/json', 415, '需要 JSON 请求')
      return parse((await read(req, maxBytes)).toString())
    }
    if (req.method === 'GET' && path === '/health') {
      res.statusCode = expected ? 200 : 503
      return send({ ok: !!expected, version: serverVersion })
    }
    const denyBeta = () => {
      res.statusCode = 403
      return send({ error: '内测码无效或验证已过期，请重新验证', reason: 'beta' })
    }
    if (!expected) return denyBeta()
    if (post && path === '/beta') {
      limit(address + '/beta', 20)
      const { code } = await json()
      if (typeof code !== 'string' || !code.trim() || !timingSafeEqual(digest(code), expected))
        return denyBeta()
      const token = randomBytes(32).toString('base64url')
      check(passes.size < 16384, 503, '内测服务忙，请稍后重试')
      passes.set(digest(token).toString('hex'), Date.now() + lifetime)
      return send({ token })
    }
    // Deny before parsing payloads, reading files, or looking up an account.
    const pass = req.headers['x-campus-beta']
    if (
      typeof pass !== 'string' ||
      !/^[\w-]{43}$/.test(pass) ||
      (passes.get(digest(pass).toString('hex')) ?? 0) <= Date.now()
    )
      return denyBeta()
    const key = digest((req.headers.authorization ?? '').replace(/^Bearer /, ''))
    if (post && (path === '/presence' || path === '/presence/leave')) {
      const body = await json(1024)
      const signed = req.headers.authorization !== undefined
      const session = signed ? key.toString('hex') : undefined
      const account = signed ? auth.get(key, Date.now()) : undefined
      if (signed) {
        check(/^Bearer [\w-]+$/.test(req.headers.authorization), 401, '登录凭据无效')
        if (!account) players.logout(session)
        check(account, 401, '登录已过期，请重新登录')
      }
      if (path === '/presence/leave') return send(players.leave(body, session))
      // A private SSH tunnel can carry multiple players over a single IP.
      // Throttle joins per address and motion separately per active ticket.
      if (body.ticket === undefined) limit(address + '/presence', 240)
      return send(players.update(body, session, account))
    }
    if (post && path === '/profile/gender') {
      const body = await json(256)
      const profile = auth.get(key, Date.now())
      check(profile && /^Bearer [\w-]+$/.test(req.headers.authorization), 401, '请先登录或重新登录')
      limit('gender' + profile.id, 60)
      check(Object.keys(body).length === 1, 400, '只能修改自己的校服设置')
      return send(
        db
          .prepare('UPDATE users SET gender=? WHERE id=? RETURNING gender')
          .get(checkedGender(body.gender), profile.id)
      )
    }
    const user = auth.get(key, Date.now())
    if (post && (path === '/register' || path === '/login')) {
      limit(address + path, 20)
      const body = await json()
      check(busy < 3, 429, '服务器忙，请稍后重试')
      busy++
      try {
        const profile = path === '/register' ? await register(db, body) : await login(db, body)
        const token = randomBytes(32).toString('base64url')
        db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(
          digest(token),
          profile.id,
          Date.now() + 12 * 3600000
        )
        return send({ token, display: display(profile), admin: !!profile.admin, gender: profile.gender })
      } finally {
        busy--
      }
    }
    if (post && path === '/logout') {
      db.prepare('DELETE FROM sessions WHERE digest=?').run(key)
      players.logout(key.toString('hex'))
      return send({})
    }
    if (req.method === 'GET' && (path === '/tracks' || path === '/pending')) {
      const pending = path === '/pending'
      check(!pending || user?.admin, 403, '仅管理员可审核')
      const rows = db
        .prepare(
          `SELECT t.id,title,category,handle,year,classroom,name,admin,
        CASE WHEN approved IS NULL THEN rights END AS rights
        FROM tracks t JOIN users u ON t.owner=u.id WHERE (approved IS NULL)=? ORDER BY t.id DESC`
        )
        .all(Number(pending))
      return send(
        rows.map((r) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          author: display(r),
          rights: r.rights,
        }))
      )
    }
    const match = path.match(/^\/tracks\/(\d{1,15})$/)
    if (match && req.method === 'GET') {
      limit(address + 'listen', 120)
      const row = db
        .prepare('SELECT samples FROM tracks WHERE id=? AND (approved IS NOT NULL OR ?=1)')
        .get(match[1], user?.admin ?? 0)
      check(row, 404, '音频不存在或尚未公开')
      const audio = wav(row.samples)
      res.setHeader('Content-Type', 'audio/wav')
      res.setHeader('Accept-Ranges', 'bytes')
      // Safari may probe the first two bytes before requesting the rest.
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      if (range) {
        const start = Number(range[1])
        const end = range[2] ? Math.min(Number(range[2]), audio.length - 1) : audio.length - 1
        if (start > end) {
          res.setHeader('Content-Range', 'bytes */' + audio.length)
          return res.writeHead(416).end()
        }
        res.statusCode = 206
        res.setHeader('Content-Range', `bytes ${start}-${end}/${audio.length}`)
        return res.end(audio.subarray(start, end + 1))
      }
      return res.end(audio)
    }
    check(user, 401, '请先登录或重新登录')
    if (post && path === '/tracks') {
      check(!user.admin, 403, '请使用校友账号投稿')
      limit('upload' + user.id, 6)
      check(req.headers['content-type'] === 'application/octet-stream', 415, '仅接收音频采样')
      const meta = parse(Buffer.from(req.headers['x-track'] ?? '', 'base64').toString())
      const title = clean(meta.title),
        rights = clean(meta.rights)
      check(
        meta.consent === true &&
          ['music', 'memory'].includes(meta.category) &&
          title.length &&
          title.length <= 60 &&
          rights.length &&
          rights.length <= 300 &&
          !/[\p{Cc}\p{Cf}]/u.test(title + rights),
        400,
        '请核对分类、标题、授权说明和公开署名同意'
      )
      check(uploads < 2, 429, '正在接收其他投稿，请稍候')
      uploads++
      try {
        const samples = await read(req, bytesPerSecond * 360)
        check(samples.length >= bytesPerSecond && samples.length % 2 === 0, 400, '只接受 1 秒至 6 分钟的音频')
        check(
          db.prepare('SELECT count(*) n FROM tracks WHERE owner=? AND approved IS NULL').get(user.id).n < 3,
          429,
          '最多同时提交 3 条待审音频'
        )
        check(
          db.prepare('SELECT coalesce(sum(length(samples)),0) n FROM tracks').get().n + samples.length <=
            1024 ** 3,
          507,
          '音频库空间不足'
        )
        const row = db
          .prepare('INSERT INTO tracks(owner,category,title,rights,submitted,samples) VALUES(?,?,?,?,?,?)')
          .run(user.id, meta.category, title, rights, Date.now(), samples)
        return send({ id: row.lastInsertRowid })
      } finally {
        uploads--
      }
    }
    if (post && match) {
      check(user.admin, 403, '仅管理员可审核')
      const body = await json()
      const id = match[1]
      let result
      if (body.action === 'approve' && body.verified === true)
        result = db
          .prepare('UPDATE tracks SET approved=?, reviewed=? WHERE id=? AND approved IS NULL')
          .run(user.id, Date.now(), id)
      else if (body.action === 'reject')
        result = db.prepare('DELETE FROM tracks WHERE id=? AND approved IS NULL').run(id)
      else if (body.action === 'remove')
        result = db.prepare('DELETE FROM tracks WHERE id=? AND approved IS NOT NULL').run(id)
      else check(false, 400, '请核实版权、录音当事人授权及署名')
      check(result.changes === 1, 409, '已处理，请刷新列表')
      return send({})
    }
    check(false, 404, '接口不存在')
  }
  const server = createServer({ requestTimeout: 90000, headersTimeout: 10000 }, (req, res) => {
    route(req, res).catch((error) => {
      if (!res.headersSent) res.writeHead(error.status || 500)
      const reason = req.url === '/beta' && error.status === 429 ? 'beta' : undefined
      res.end(JSON.stringify({ error: error.status ? error.message : '服务异常，请稍后重试', reason }))
    })
  })
  const cleanup = setInterval(() => {
    const now = Date.now()
    players.expire(now)
    for (const [hash, expires] of passes) if (expires <= now) passes.delete(hash)
  }, 1000).unref()
  server.once('close', () => clearInterval(cleanup))
  return server
}
