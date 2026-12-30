import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { startOnlineDev } from '../tools/dev-online.mjs'

async function post(run, path, body, token) {
  return fetch(run.endpoint + path, {
    method: 'POST',
    headers: {
      Origin: new URL(run.url).origin,
      'Content-Type': 'application/json',
      ...(token ? { 'X-Campus-Beta': token } : {}),
    },
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  })
}

test('一键联调隔离正式配置，重启后清空测试数据、轮换临时口令并释放端口', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'campus-dev-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  // The test runner gives each test file its own process.
  process.env.CAMPUS_DATA = dir
  process.env.CAMPUS_ORIGIN = 'https://example.invalid'
  process.env.CAMPUS_BETA_HASH = 'invalid'
  process.env.VITE_CAMPUS_API = 'https://example.invalid/api'

  const reserved = createServer().listen(0, '127.0.0.1')
  await once(reserved, 'listening')
  const port = reserved.address().port
  try {
    await assert.rejects(startOnlineDev({ port }), /already in use|EADDRINUSE/i)
  } finally {
    await new Promise((resolve) => reserved.close(resolve))
  }

  const first = await startOnlineDev({ port })
  const scratch = { handle: 'dev-test', password: first.accounts[0].password }
  try {
    const script = await (await fetch(first.url + 'src/online/access.ts')).text()
    assert.ok(script.includes(first.endpoint) && !script.includes('example.invalid'))
    for (const secret of [first.code, ...first.accounts.map((a) => a.password)]) {
      assert.ok(!script.includes(secret))
    }
    const { token } = await (await post(first, '/beta', { code: first.code })).json()
    const profile = { ...scratch, name: '临时测试', year: '00', classroom: '2' }
    assert.equal((await post(first, '/register', profile, token)).status, 200)
  } finally {
    await first.close()
  }

  const next = await startOnlineDev({ port })
  try {
    assert.ok(next.accounts.every((a, i) => a.password !== first.accounts[i].password))
    assert.equal((await post(next, '/beta', { code: first.code })).status, 403)
    const { token } = await (await post(next, '/beta', { code: next.code })).json()
    assert.equal((await post(next, '/login', scratch, token)).status, 401)
    for (const account of next.accounts) {
      const response = await post(next, '/login', account, token)
      assert.equal(response.status, 200)
      assert.equal((await response.json()).admin, account.admin)
    }
    assert.deepEqual(readdirSync(dir), [])
  } finally {
    await next.close()
  }
})
