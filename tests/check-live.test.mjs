import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkLive } from '../tools/check-live.mjs'

const sha = 'c'.repeat(40)
function fixture(t, serve) {
  const dir = mkdtempSync(join(tmpdir(), 'pages-check-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const site = { 'index.html': '<html>game</html>' }
  for (let i = 0; i < 14; i++) site['assets/' + i + '.glb'] = Buffer.from([0, 254, i])
  const files = Object.fromEntries(
    Object.entries(site).map(([key, data]) => [key, createHash('sha256').update(data).digest('hex')])
  )
  site['version.json'] = JSON.stringify({
    sourceCommit: sha,
    buildTime: new Date().toISOString(),
    version: '0.1.0',
    files,
  })
  writeFileSync(join(dir, 'version.json'), site['version.json'])
  let elapsed = 0,
    active = 0
  const stats = { peak: 0, requests: {}, delays: [] }
  async function request(url, options) {
    assert.equal(url.origin, 'https://thinkmaton.github.io')
    assert.ok(url.pathname.startsWith('/Anime-Campus/'))
    assert.equal(options.redirect, 'error')
    assert.equal(options.cache, 'no-store')
    assert.ok(options.signal instanceof AbortSignal)
    const path = url.pathname.slice('/Anime-Campus/'.length)
    const hit = (stats.requests[path] = (stats.requests[path] || 0) + 1)
    stats.peak = Math.max(stats.peak, ++active)
    await Promise.resolve()
    active--
    const bytes = site[path || 'index.html']
    return serve(path, hit, bytes) ?? new Response(bytes)
  }
  const options = {
    request,
    now: () => elapsed,
    pause: async (ms) => {
      stats.delays.push(ms)
      elapsed += ms
    },
    log: () => {},
  }
  return { dir, stats, run: (commit = sha) => checkLive(dir, commit, options) }
}

test('Pages 等待首次发布和首页更新，限制并发，逐个检查二进制文件并重试失败资源', async (t) => {
  const { run, stats } = fixture(t, (path, hit) => {
    if (path === 'version.json' && hit === 1) return new Response('waiting', { status: 404 })
    if (path === '' && hit === 1) return new Response('old landing page')
    if (path === 'assets/6.glb' && hit === 1) throw new Error('network unavailable')
  })
  await run()
  assert.deepEqual(stats.delays, [10000, 10000, 10000])
  assert.equal(stats.peak, 6)
  assert.equal(stats.requests['index.html'], 1)
  for (let i = 0; i < 14; i++) assert.equal(stats.requests['assets/' + i + '.glb'], i === 6 ? 2 : 1)
})

test('Pages 拒绝相同提交但不同内容的版本清单，超过总时限返回具体失败', async (t) => {
  const { run, stats } = fixture(t, (path, hit, bytes) =>
    path === 'version.json' && hit > 1 ? new Response(bytes + ' ') : null
  )
  await assert.rejects(run(), /6 minutes.*version.json: version mismatch/)
  assert.equal(
    stats.delays.reduce((a, b) => a + b, 0),
    360000
  )
  assert.equal(stats.requests['assets/0.glb'], 1)
})

test('Pages 版本正确但资源哈希不匹配时报告文件路径', async (t) => {
  const { run } = fixture(t, (path) => (path === 'assets/3.glb' ? new Response('changed') : null))
  await assert.rejects(run(), /assets\/3.glb: SHA-256 mismatch/)
})

test('Pages 本地清单提交或路径无效时不访问网络', async (t) => {
  const { dir, run, stats } = fixture(t, () => {})
  await assert.rejects(run('a'.repeat(40)), /Local version/)
  const files = { 'index.html': '0'.repeat(64), '//invalid.example': '0'.repeat(64) }
  writeFileSync(join(dir, 'version.json'), JSON.stringify({ sourceCommit: sha, files }))
  await assert.rejects(run(), /Invalid path/)
  assert.deepEqual(stats.requests, {})
})
