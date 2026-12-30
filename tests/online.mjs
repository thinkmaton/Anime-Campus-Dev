import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { openDatabase, register } from '../server/accounts.mjs'
import { api } from '../server/api.mjs'
import { betaFixture } from './beta-browser.mjs'

mkdirSync('test-results', { recursive: true })
const db = openDatabase(':memory:')
const password = randomBytes(18).toString('hex')
await register(db, { handle: '测试审核员', password }, true)
const web = await createServer({
  cacheDir: 'node_modules/.vite-online',
  server: { port: 5197, watch: null, hmr: false, host: '127.0.0.1' },
  logLevel: 'error',
  define: { 'import.meta.env.VITE_CAMPUS_API': JSON.stringify('http://127.0.0.1:8797') },
})
await web.listen()
const origin = 'http://127.0.0.1:' + web.httpServer.address().port
const beta = betaFixture()
const backend = api(db, origin, beta.hash).listen(8797, '127.0.0.1')
await once(backend, 'listening')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
try {
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1080, height: 660 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(12000)
  const click = (s) => page.click(s)
  const text = (t) => page.getByRole('button', { name: t, exact: true }).click()
  const field = (name, value) => page.fill('[name="' + name + '"]', value)
  async function shot(name) {
    await page.waitForTimeout(260)
    await page.screenshot({ path: 'test-results/' + name + '.jpg' })
  }
  const watchPlayers = () => {
    const Native = window.Audio
    window.players = []
    window.Audio = class extends Native {
      constructor(...args) {
        super(...args)
        window.players.push(this)
      }
    }
  }
  const playing = (target) =>
    target.waitForFunction(() =>
      window.players.some(
        (a) =>
          a.src.startsWith('blob:') && a.currentTime > 0.05 && !a.paused && Math.abs(a.duration - 4) < 0.01
      )
    )
  async function playAudio(target, action, reviewing = false) {
    const [response] = await Promise.all([
      target.waitForResponse(
        (r) => r.request().method() === 'GET' && /^\/tracks\/\d+$/.test(new URL(r.url()).pathname)
      ),
      action(),
    ])
    assert.equal(response.status(), 200)
    assert.equal(response.headers()['content-type'], 'audio/wav')
    assert.equal(new URL(response.url()).search, '')
    const headers = response.request().headers()
    assert.ok(headers['x-campus-beta'])
    assert.equal(Boolean(headers.authorization), reviewing)
    await playing(target)
  }
  await page.addInitScript(watchPlayers)
  await page.goto(origin + '/?qa=1')
  await page.waitForFunction(() => window.campusQA)
  await shot('home-after')
  await beta.verify(page)
  await text('首次注册')
  await page.check('#uniform [value=female]')
  await shot('online-register')
  for (const [key, value] of Object.entries({
    handle: '测试校友',
    year: '08',
    classroom: '14',
    name: '示例甲',
    password,
  }))
    await field(key, value)
  await text('注册并登录')
  await page.waitForSelector('#identity')
  assert.equal(await page.textContent('#identity'), '测试校友（08届14班示例甲）')
  assert.ok(await page.isChecked('#uniform [value=female]'))
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/profile/gender') && r.status() === 200),
    page.check('#uniform [value=male]'),
  ])
  await page.waitForFunction(() => window.campusQA.stats().multiplayer.gender === 'male')
  await click('#dismiss')
  async function enter() {
    await click('#memories')
    await shot('album-after')
    await click('[data-scene="4"]')
    await page.waitForSelector('#walkTools')
    await page.waitForFunction(() => window.campusQA.stats().memory?.ready)
    assert.equal(await page.isVisible('#stereoTarget'), false)
    await shot('dorm-entry')
    await page.keyboard.down('w')
    await page.waitForSelector('#stereoTarget')
    await page.keyboard.up('w')
    await shot('dorm-near')
    await click('#stereoTarget')
  }
  await enter()
  await text('回忆中的声音')
  await text('上传音频')
  await field('title', '测试音')
  await field('rights', '测试合成信号')
  const buf = Buffer.alloc(44 + 4 * 48000)
  buf.write('RIFF')
  buf.writeUInt32LE(buf.length - 8, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(24000, 24)
  buf.writeUInt32LE(48000, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(buf.length - 44, 40)
  for (let i = 44; i < buf.length; i += 2) buf.writeInt16LE(Math.round(1200 * Math.sin(i * 0.05)), i)
  await page.setInputFiles('[name=file]', { name: 'test.wav', mimeType: 'audio/wav', buffer: buf })
  await page.check('[name=consent]')
  await text('提交审核')
  await page.getByText('已提交，审核通过后公开').waitFor()
  assert.equal(await page.locator('.track').count(), 0)
  await click('#dismiss')
  await click('#toAlbum')
  await click('#close')
  await click('#account')
  await text('退出登录')
  await text('管理员')
  await field('handle', '测试审核员')
  await field('password', password)
  await text('管理员登录')
  await page.waitForSelector('#identity')
  await text('审核音频')
  await playAudio(page, () => text('试听'), true)
  await shot('online-review')
  await page.check('#tracks input')
  await text('通过并公开')
  await page.getByText('暂无音频').waitFor()
  assert.ok(await page.evaluate(() => window.players.every((a) => !a.src.startsWith('blob:'))))
  await text('账号')
  await text('退出登录')
  await text('以游客身份进入')
  await enter()
  await text('回忆中的声音')
  await page.getByText('测试校友（08届14班示例甲）', { exact: true }).waitFor()
  await playAudio(page, () => text('随机播放'))
  await shot('online-play')
  await text('暂停')
  await playAudio(page, () => text('播放'))
  await click('#dismiss')
  await page.keyboard.press('v')
  assert.ok(await page.evaluate(() => window.players.some((a) => a.src.startsWith('blob:') && a.muted)))
  await page.keyboard.press('v')
  await page.keyboard.press('m')
  await page.waitForSelector('#panel.map')
  assert.ok(await page.evaluate(() => window.players.every((a) => !a.src.startsWith('blob:') || a.paused)))
  await click('#close')
  await playing(page)
  await page.keyboard.down('w')
  await page.waitForTimeout(1250)
  await page.keyboard.up('w')
  const state = await page.evaluate(() => window.campusQA.stats().memory)
  assert.ok(state.z >= -2.06 && state.z < -1.9 && state.grounded)
  await page.keyboard.press('e')
  await page.waitForSelector('#categories')
  await page.keyboard.press('Escape')
  await click('#toAlbum')
  assert.ok(await page.evaluate(() => window.players.every((a) => !a.src.startsWith('blob:'))))
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  await phone.addInitScript(watchPlayers)
  await phone.goto(origin + '/?qa=1')
  await phone.waitForFunction(() => window.campusQA)
  await beta.verify(phone, true)
  await phone.getByRole('button', { name: '首次注册' }).tap()
  await phone.screenshot({ path: 'test-results/dorm-phone-register.jpg' })
  await phone.getByRole('button', { name: '游客登录', exact: true }).tap()
  await phone.tap('#guest')
  await phone.tap('#memories')
  await phone.tap('[data-scene="4"]')
  await phone.waitForSelector('#walkTools')
  const rect = await phone.locator('#pad').boundingBox()
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  const cdp = await phone.context().newCDPSession(phone)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 44, y }] })
  await phone.waitForSelector('#stereoTarget', { timeout: 5000 })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await phone.tap('#stereoTarget')
  await phone.getByRole('button', { name: '回忆中的声音' }).tap()
  await phone.getByText('测试校友（08届14班示例甲）', { exact: true }).waitFor()
  await playAudio(phone, () => phone.getByRole('button', { name: '播放', exact: true }).tap())
  await phone.waitForSelector('#pauseTrack')
  await phone.screenshot({ path: 'test-results/dorm-phone-play.jpg' })
  await phone.tap('#dismiss')
  await phone.tap('#toAlbum')
  assert.deepEqual(errors, [])
  console.log('校友投稿、管理员试听审核、游客随机及列表播放、静音、地图、碰撞与离开场景检查通过')
} finally {
  await browser.close()
  backend.close()
  await web.close()
  db.close()
}
