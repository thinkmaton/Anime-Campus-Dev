import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, readdirSync, statSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openDatabase } from '../server/accounts.mjs'
import { api, clientAddress, serverVersion } from '../server/api.mjs'

const origin = 'http://127.0.0.1:5173'
const pages = 'https://thinkmaton.github.io'
const generate = () => randomBytes(24).toString('base64url')
const sha = (value) => createHash('sha256').update(value).digest('hex')
const verify = (url, code, headers = {}) =>
  fetch(url + '/beta', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ code }),
  })

async function fixture(t, codeHash, origins = origin, trusted = false) {
  const db = openDatabase(':memory:')
  const server = api(db, origins, codeHash, trusted).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    db.close()
  })
  return 'http://127.0.0.1:' + server.address().port
}

test('Pages 与本机来源共享同一服务，仅回显严格命中的单个来源', async (t) => {
  const code = generate()
  const root = await fixture(t, sha(code), origin + ', ' + pages)
  for (const [i, source] of [pages, origin].entries()) {
    const preflight = await fetch(root + '/presence', { method: 'OPTIONS', headers: { Origin: source } })
    assert.equal(preflight.status, 204)
    assert.equal(preflight.headers.get('access-control-allow-origin'), source)
    assert.equal(preflight.headers.get('vary'), 'Origin')
    const { token } = await (await verify(root, code, { Origin: source })).json()
    const result = await fetch(root + '/presence', {
      method: 'POST',
      headers: { Origin: source, 'Content-Type': 'application/json', 'X-Campus-Beta': token },
      body: JSON.stringify({ room: 'campus', x: i, y: 0, z: 20, yaw: 0, speed: 0, pose: 'stand' }),
    })
    assert.equal(result.headers.get('access-control-allow-origin'), source)
    assert.equal((await result.json()).count, i + 1)
  }
  for (const source of [
    'null',
    pages + '.example.org',
    pages + ':8443',
    pages + '/Anime-Campus/',
    pages + ', ' + origin,
  ]) {
    const response = await verify(root, code, { Origin: source })
    assert.equal(response.status, 403)
    assert.equal(response.headers.get('access-control-allow-origin'), null)
  }
  const cli = await fetch(root + '/health')
  assert.equal(cli.status, 200)
  assert.equal(cli.headers.get('access-control-allow-origin'), null)
  await rejected(await fetch(root + '/tracks'))
})

test('来源配置拒绝通配符、路径、外部明文 HTTP 和空项', () => {
  const db = openDatabase(':memory:')
  try {
    for (const item of [
      '*',
      'https://*.github.io',
      pages + '/Anime-Campus/',
      'http://thinkmaton.github.io',
      'https://user@example.org',
      'file:///',
      '',
    ]) {
      assert.throws(() => api(db, origin + ',' + item, sha(generate())), /CAMPUS_ORIGIN/)
    }
  } finally {
    db.close()
  }
})

test('默认忽略代理头，仅允许受信回环代理传入单个有效客户端地址', async (t) => {
  const forwarded = (peer, value) => ({ socket: { remoteAddress: peer }, headers: { 'x-real-ip': value } })
  const peer = '127.0.0.1',
    external = '192.0.2.1'
  assert.equal(clientAddress(forwarded(peer, external)), peer)
  assert.equal(clientAddress(forwarded(external, '192.0.2.2'), true), external)
  assert.equal(clientAddress(forwarded('::1', '2001:db8::1'), true), '2001:db8::1')
  assert.equal(clientAddress(forwarded('::ffff:127.0.0.1', external), true), external)
  for (const value of [
    undefined,
    'bad',
    '192.0.2.1:80',
    external + ', 192.0.2.2',
    [external],
    'fe80::1%eth0',
  ]) {
    assert.equal(clientAddress(forwarded(peer, value), true), peer)
  }
  for (const trusted of [false, true]) {
    const code = generate()
    const root = await fixture(t, sha(code), origin, trusted)
    for (let i = 0; i < 20; i++) await rejected(await verify(root, generate(), { 'X-Real-IP': external }))
    await rejected(await verify(root, code, { 'X-Real-IP': external }), 429)
    const other = await verify(root, code, { 'X-Real-IP': '192.0.2.2' })
    assert.equal(other.status, trusted ? 200 : 429)
  }
})

async function rejected(response, status = 403) {
  assert.equal(response.status, status)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const body = await response.json()
  assert.deepEqual(Object.keys(body).sort(), ['error', 'reason'])
  assert.equal(body.reason, 'beta')
  assert.match(body.error, /\p{Script=Han}/u)
  return body
}

test('未配置或无效的摘要拒绝所有业务请求，允许指定来源的 CORS 预检', async (t) => {
  const code = generate()
  for (const invalid of [undefined, sha(code).slice(1), 'g' + sha(code).slice(1)]) {
    const base = await fixture(t, invalid)
    const health = await fetch(base + '/health')
    assert.equal(health.status, 503)
    assert.deepEqual(await health.json(), { ok: false, version: serverVersion })
    await rejected(await verify(base, code))
    await rejected(await fetch(base + '/tracks'))
  }
  const base = await fixture(t, sha(code))
  const preflight = await fetch(base + '/presence', {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Headers': 'X-Campus-Beta,Content-Type' },
  })
  assert.equal(preflight.status, 204)
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
  assert.match(preflight.headers.get('access-control-allow-headers'), /x-campus-beta/i)
  const other = await fetch(base + '/beta', { method: 'OPTIONS', headers: { Origin: 'https://example.org' } })
  assert.equal(other.status, 403)
  assert.equal(other.headers.get('access-control-allow-origin'), null)
})

test('内测准入独立于账号和联机票据，覆盖音频文件、位置与全部现有业务入口', async (t) => {
  const code = generate()
  const base = await fixture(t, sha(code).toUpperCase())
  const health = await fetch(base + '/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { ok: true, version: serverVersion })
  const expected = await rejected(await verify(base, generate()))
  for (const invalid of [undefined, null, false, {}, [], sha(code)]) {
    assert.deepEqual(await rejected(await verify(base, invalid)), expected)
  }
  const response = await verify(base, code)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const result = await response.json()
  assert.deepEqual(Object.keys(result), ['token'])
  const { token } = result
  assert.match(token, /^[\w-]{43}$/)
  assert.notEqual(token, (await (await verify(base, code)).json()).token)
  const headers = { 'X-Campus-Beta': token, 'Content-Type': 'application/json' }
  assert.equal((await fetch(base + '/tracks', { headers })).status, 200)
  const session = await fetch(base + '/register', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      handle: '内测示例',
      password: generate(),
      year: '08',
      classroom: '14',
      name: '示例丙',
    }),
  })
  assert.equal(session.status, 200)
  const account = (await session.json()).token
  const auth = { Authorization: 'Bearer ' + account }
  for (const path of ['/tracks', '/pending', '/tracks/1']) {
    await rejected(await fetch(base + path, { headers: { ...auth, Range: 'bytes=0-1' } }))
  }
  for (const path of [
    '/presence',
    '/presence/leave',
    '/register',
    '/login',
    '/logout',
    '/profile/gender',
    '/tracks',
    '/tracks/1',
  ]) {
    await rejected(await fetch(base + path, { method: 'POST', headers: auth }))
  }
  await rejected(await fetch(base + '/presence', { method: 'POST' }))
  for (const tokenOrCode of [account, code, generate()]) {
    await rejected(await fetch(base + '/tracks', { headers: { 'X-Campus-Beta': tokenOrCode } }))
  }
  // A beta pass alone does not grant upload or review rights.
  assert.equal((await fetch(base + '/tracks', { method: 'POST', headers })).status, 401)
  const pending = await fetch(base + '/pending', { headers })
  assert.equal(pending.status, 403)
  assert.equal((await pending.json()).reason, undefined)
  assert.equal(
    (
      await fetch(base + '/profile/gender', {
        method: 'POST',
        headers: { ...headers, ...auth },
        body: JSON.stringify({ gender: 'female' }),
      })
    ).status,
    200
  )
  const restart = await fixture(t, sha(code))
  await rejected(await fetch(restart + '/tracks', { headers }))
})

test('校验限流，一分钟后可再试，12 小时内的请求不续期', async (t) => {
  let time = Date.now()
  t.mock.method(Date, 'now', () => time)
  const code = generate()
  const base = await fixture(t, sha(code))
  for (let i = 0; i < 20; i++) await rejected(await verify(base, generate()))
  await rejected(await verify(base, code), 429)
  time += 60001
  const token = (await (await verify(base, code)).json()).token
  const tracks = () => fetch(base + '/tracks', { headers: { 'X-Campus-Beta': token } })
  time += 12 * 3600000 - 1
  assert.equal((await tracks()).status, 200)
  time++
  await rejected(await tracks())
})

test('独立四文件部署可离线核对版本，换行和路径不影响指纹，任一源码变化都会改变指纹', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'campus-version-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const files = ['accounts.mjs', 'api.mjs', 'main.mjs', 'presence.mjs']
  for (const name of files) {
    const source = readFileSync(new URL('../server/' + name, import.meta.url), 'utf8')
    writeFileSync(join(dir, name), source.replace(/\r?\n/g, '\r\n'))
  }
  function version() {
    const result = spawnSync(process.execPath, ['main.mjs', 'version'], {
      cwd: dir,
      env: {},
      encoding: 'utf8',
      timeout: 5000,
    })
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(readdirSync(dir).sort(), files, '查询版本不应创建数据目录')
    assert.match(result.stdout, /^[0-9a-f]{64}\n$/)
    return result.stdout.trim()
  }
  assert.equal(version(), serverVersion)
  for (const name of files) {
    const path = join(dir, name)
    const source = readFileSync(path, 'utf8')
    writeFileSync(path, source + '\n// Changed\n')
    assert.notEqual(version(), serverVersion, name)
    writeFileSync(path, source)
  }
})

test('set-beta 仅通过标准输入写入私有摘要文件，重启读取且环境变量优先', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'campus-beta-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const env = { CAMPUS_DATA: dir, CAMPUS_PORT: '0', CAMPUS_ORIGIN: origin + ',' + pages }
  const configure = (input, ok = true) => {
    const result = spawnSync(process.execPath, ['server/main.mjs', 'set-beta'], {
      input,
      env,
      encoding: 'utf8',
    })
    assert.equal(result.status === 0, ok)
    if (input.trim()) assert.ok(!(result.stdout + result.stderr).includes(input.trim()))
  }
  const file = join(dir, 'beta.sha256')
  const code = generate()
  configure(code + '\r\n')
  assert.deepEqual(readdirSync(dir), ['beta.sha256'])
  assert.ok(readFileSync(file, 'utf8') === sha(code))
  configure('\n', false)
  configure(generate() + '\n' + generate(), false)
  assert.ok(readFileSync(file, 'utf8') === sha(code))
  const rotated = generate()
  configure(rotated + '\n')
  assert.ok(readFileSync(file, 'utf8') === sha(rotated))
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600)
  for (const fromEnv of [false, true]) {
    const current = fromEnv ? generate() : rotated
    const child = spawn(process.execPath, ['server/main.mjs'], {
      env: fromEnv ? { ...env, CAMPUS_BETA_HASH: sha(current) } : env,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    try {
      const [output] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit')])
      assert.ok(Buffer.isBuffer(output))
      const port = output.toString().match(/端口 (\d+)/)?.[1]
      assert.ok(port)
      const root = 'http://127.0.0.1:' + port
      await rejected(await verify(root, fromEnv ? rotated : code))
      assert.equal((await verify(root, current)).status, 200)
      assert.equal((await verify(root, current, { Origin: pages })).status, 200)
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        const done = once(child, 'exit')
        child.kill()
        await done
      }
    }
  }
})
