import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { openDatabase, register } from '../server/accounts.mjs'
import { api } from '../server/api.mjs'
import { betaFixture } from './beta-browser.mjs'

// Separate origins and a disposable database keep this independent of any live account service.
const origin = 'http://127.0.0.1:5198'
const endpoint = 'http://127.0.0.1:8798'
const db = openDatabase(':memory:')
const beta = betaFixture()
const backend = api(db, origin, beta.hash)
const errors = []
const handle = '夏日汽水'
const password = randomBytes(20).toString('hex')
let web, browser

async function openPlayer(phone) {
  const page = await browser.newPage({
    viewport: phone ? { width: 844, height: 390 } : { width: 1152, height: 700 },
    hasTouch: phone,
    isMobile: phone,
  })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(origin + '/?qa=1')
  await page.waitForFunction(() => window.campusQA)
  return page
}

const stats = (page) => page.evaluate(() => window.campusQA.stats())
const shot = (page, name) => page.screenshot({ path: 'test-results/multi-' + name + '.jpg', quality: 92 })
const room = (page, expected, count) =>
  page.waitForFunction(
    ([expected, count]) => {
      const m = window.campusQA.stats().multiplayer
      return m.status === 'online' && m.room === expected && m.count === count && m.peers.length === count - 1
    },
    [expected, count]
  )

// Check the interpolated remote avatar against the other browser's local controller.
async function sees(observer, other) {
  const { x, z, yaw, multiplayer } = await stats(other)
  await observer.waitForFunction(
    ({ x, z, yaw, name }) => {
      const avatar = window.campusQA.stats().multiplayer.peers[0]
      return (
        avatar?.visible &&
        avatar.name === name &&
        Math.hypot(avatar.x - x, avatar.z - z) < 0.3 &&
        Math.cos(avatar.yaw - yaw) > 0.997
      )
    },
    { x, z, yaw, name: multiplayer.self }
  )
}

async function hold(page, key, until) {
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(until)
  } finally {
    await page.keyboard.up(key)
  }
}

async function swipe(phone, x, y, dx, dy, until) {
  const cdp = await phone.context().newCDPSession(phone)
  try {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy }] })
    await phone.waitForFunction(until)
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
  }
}

try {
  mkdirSync('test-results', { recursive: true })
  await register(db, { handle, password, year: '08', classroom: '14', name: '示例甲', gender: 'female' })
  backend.listen(8798, '127.0.0.1')
  await once(backend, 'listening')
  web = await createServer({
    cacheDir: 'node_modules/.vite-multiplayer',
    server: { port: 5198, watch: null, hmr: false, strictPort: true, host: '127.0.0.1' },
    logLevel: 'error',
    define: { 'import.meta.env.VITE_CAMPUS_API': JSON.stringify(endpoint) },
  })
  await web.listen()
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  )
  const [desktop, phone] = await Promise.all([openPlayer(false), openPlayer(true)])
  await Promise.all([beta.verify(desktop), beta.enterGuest(phone, true)])
  await desktop.getByRole('button', { name: '校友登录', exact: true }).click()
  await desktop.fill('#credentials [name=handle]', handle)
  await desktop.fill('#credentials [name=password]', password)
  await desktop.click('#credentials button')
  await desktop.waitForSelector('#identity')
  assert.ok(await desktop.isChecked('#uniform [value=female]'))
  await desktop.click('#dismiss')
  await phone.tap('#play')
  await room(phone, 'campus', 1)
  await phone.evaluate(() => window.campusQA.visit(0, 20, 0, -0.12, 0))
  await shot(phone, 'gate-alone')
  await desktop.click('#play')
  await Promise.all([room(phone, 'campus', 2), room(desktop, 'campus', 2)])
  assert.equal((await stats(desktop)).multiplayer.self, handle)
  const guest = (await stats(phone)).multiplayer.self
  assert.match(guest, /^游客/)
  await desktop.evaluate(() => window.campusQA.visit(0, 15, Math.PI, -0.12, 0))
  await Promise.all([sees(phone, desktop), sees(desktop, phone)])
  assert.equal((await stats(phone)).multiplayer.peers[0].gender, 'female')
  assert.equal((await stats(desktop)).multiplayer.peers[0].gender, 'male')
  assert.equal(await desktop.innerText('#playerId'), handle)
  assert.equal(await phone.innerText('#playerId'), guest)
  assert.ok(!(await desktop.textContent('#hud')).includes('示例甲'))
  assert.equal(await phone.textContent('#presenceCount'), '同场 2 人')
  assert.ok(await phone.isVisible('#nearestPlayer'))
  await shot(phone, 'gate-phone')
  await shot(desktop, 'gate-desktop')

  await hold(desktop, 'w', () => window.campusQA.stats().z > 16.3)
  await sees(phone, desktop)
  await swipe(phone, 610, 160, -100, 0, () => window.campusQA.stats().yaw > 0.4)
  await sees(desktop, phone)
  await desktop.keyboard.press('Space')
  await phone.waitForFunction(() => {
    const avatar = window.campusQA.stats().multiplayer.peers[0]
    return avatar?.pose === 'jump' && avatar.y > 0.1
  })
  await phone.waitForFunction(() => window.campusQA.stats().multiplayer.peers[0]?.pose === 'stand')

  // Interrupt just one player's position updates, keeping both games running.
  const presence = endpoint + '/presence'
  await desktop.route(presence, (route) => route.abort('failed'))
  await desktop.waitForFunction(() => window.campusQA.stats().multiplayer.status === 'retrying')
  // Leave the network down through expiry. A successful rejoin requires a
  // new ticket, while retaining the account's name and the local position.
  await room(phone, 'campus', 1)
  assert.equal((await stats(desktop)).multiplayer.peers.length, 0)
  await desktop.unroute(presence)
  await Promise.all([room(phone, 'campus', 2), room(desktop, 'campus', 2)])
  await sees(phone, desktop)

  await desktop.keyboard.press('Escape')
  await desktop.click('#options')
  const toggle = desktop.locator('[data-option="multiplayer"]')
  await toggle.uncheck()
  await desktop.waitForFunction(() => window.campusQA.stats().multiplayer.status === 'offline')
  assert.equal(await desktop.textContent('#playerId'), handle)
  await room(phone, 'campus', 1)
  assert.equal((await stats(desktop)).multiplayer.peers.length, 0)
  assert.equal(await phone.isVisible('#nearestPlayer'), false)
  await toggle.check()
  await desktop.click('#close')
  await desktop.click('#continue')
  await Promise.all([room(phone, 'campus', 2), room(desktop, 'campus', 2)])
  assert.equal((await stats(phone)).multiplayer.peers[0].name, handle)

  // Both browsers must agree on the shove. Turn one player around and
  // have both hold forward, then let one of them yield.
  // Publish the departure from the spawn first. Otherwise the new arrival
  // correctly chooses a free offset, invalidating this head-on alignment.
  await phone.evaluate(() => window.campusQA.visit(0, 18, Math.PI, -0.13, 0))
  await sees(desktop, phone)
  await desktop.evaluate(() => window.campusQA.visit(0, 20, 0, -0.13, 0))
  await Promise.all([sees(phone, desktop), sees(desktop, phone)])
  await desktop.keyboard.down('w')
  await phone.waitForFunction(() => window.campusQA.stats().z < 17.35)
  await desktop.keyboard.up('w')
  await desktop.waitForTimeout(550)
  await Promise.all([desktop.keyboard.down('w'), phone.keyboard.down('w')])
  await desktop.waitForTimeout(1200)
  const a = await stats(desktop),
    b = await stats(phone)
  assert.ok(a.z - b.z >= 0.5 && a.z - b.z < 0.8, '面对面对顶未停稳')
  await shot(desktop, 'contact')
  await desktop.waitForTimeout(750)
  assert.ok(Math.abs((await stats(desktop)).z - a.z) < 0.07)
  assert.ok(Math.abs((await stats(phone)).z - b.z) < 0.07)
  await phone.keyboard.up('w')
  await phone.waitForFunction((z) => window.campusQA.stats().z < z - 0.55, b.z)
  await desktop.keyboard.up('w')
  console.log('两端校服、单向推动、正面对顶与松键后恢复通过')

  // The remote character must follow the seated model, not the saved standing position.
  await desktop.evaluate(() => window.campusQA.visit(-119, -86.9, 0, -0.2, 0.32))
  await phone.evaluate(() => window.campusQA.visit(-118, -85, 0, -0.2, 0.32))
  await desktop.waitForSelector('#action:has-text("坐下休息")')
  await desktop.keyboard.press('f')
  await desktop.keyboard.press('e')
  await desktop.waitForFunction(() => {
    const s = window.campusQA.stats()
    return s.third && s.boarding && s.avatar
  })
  const seated = (await stats(desktop)).avatar
  await phone.waitForFunction(({ x, y, z }) => {
    const other = window.campusQA.stats().multiplayer.peers[0]
    return other?.pose === 'sit' && Math.hypot(other.x - x, other.y - y, other.z - z) < 0.01
  }, seated)
  assert.equal(await desktop.innerText('#selfName'), '我（' + handle + '）')
  await shot(desktop, 'seated-self')
  await shot(phone, 'seated-peer')
  await desktop.keyboard.press('e')
  await phone.waitForFunction(() => window.campusQA.stats().multiplayer.peers[0]?.pose === 'stand')
  await desktop.keyboard.press('f')
  await sees(phone, desktop)
  console.log('本人和同场玩家的账号 ID、游客编号、三人称坐姿位置与起身同步通过')

  await desktop.keyboard.press('r')
  await desktop.click('[data-scene="4"]')
  await Promise.all([room(phone, 'campus', 1), room(desktop, 'dorm', 1)])
  await phone.tap('#pause')
  await phone.tap('#pauseAlbum')
  await phone.tap('[data-scene="2"]')
  await Promise.all([room(phone, 'square', 1), room(desktop, 'dorm', 1)])
  await phone.tap('#toAlbum')
  await phone.tap('[data-scene="4"]')
  await Promise.all([room(phone, 'dorm', 2), room(desktop, 'dorm', 2)])
  const pad = await phone.locator('#pad').boundingBox()
  await swipe(
    phone,
    pad.x + pad.width / 2,
    pad.y + pad.height / 2,
    0,
    -44,
    () => window.campusQA.stats().memory.z < -0.75
  )
  await phone.tap('#crouch')
  await desktop.waitForFunction(() => window.campusQA.stats().multiplayer.peers[0]?.pose === 'crouch')
  await phone.waitForFunction(() => window.campusQA.stats().memory.eye < 1.09)
  await sees(desktop, phone)
  assert.equal((await stats(desktop)).multiplayer.peers[0].name, guest)
  assert.equal((await stats(phone)).multiplayer.peers[0].name, handle)
  await shot(desktop, 'dorm')

  await phone.tap('#toAlbum')
  await phone.tap('#close')
  await phone.tap('#continue')
  await room(desktop, 'dorm', 1)
  await shot(desktop, 'dorm-alone')
  await desktop.click('#toAlbum')
  await desktop.click('#close')
  await Promise.all([room(phone, 'campus', 2), room(desktop, 'campus', 2)])
  assert.equal((await stats(desktop)).multiplayer.peers[0].name, guest)
  assert.equal((await stats(phone)).multiplayer.peers[0].name, handle)
  await phone.close()
  await room(desktop, 'campus', 1)
  assert.deepEqual(errors, [])
  console.log('双浏览器互见、移动转向、跳跃、重连、联机开关、回忆隔离、身份保持、宿舍触控与离场清理通过')
} finally {
  await browser?.close()
  backend.close()
  await web?.close()
  db.close()
}
