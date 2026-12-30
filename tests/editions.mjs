// Account and live-player traffic must remain absent in solo play, even
// with a reachable backend and a previously enabled multiplayer preference.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { api } from '../server/api.mjs'
import { openDatabase } from '../server/accounts.mjs'
import { betaFixture } from './beta-browser.mjs'

const origin = 'http://127.0.0.1:5196'
const db = openDatabase(':memory:')
const fixture = betaFixture()
const service = api(db, origin, fixture.hash).listen(0, '127.0.0.1')
await once(service, 'listening')
const base = 'http://127.0.0.1:' + service.address().port
const requests = []
service.on('request', (req) => requests.push(req.url))
let web, browser
try {
  web = await createServer({
    cacheDir: 'node_modules/.vite-editions',
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 5196, strictPort: true, watch: null, hmr: false },
    define: { 'import.meta.env.VITE_CAMPUS_API': JSON.stringify(base) },
  })
  await web.listen()
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  )
  mkdirSync('test-results', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1240, height: 735 } })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const click = (selector) => page.click(selector)
  const stats = () => page.evaluate(() => window.campusQA.stats())
  const shot = async (id) => {
    await page.waitForTimeout(220)
    await page.screenshot({ path: 'test-results/edition-' + id + '.jpg', quality: 92 })
  }
  await page.goto(origin + '/?qa=1')
  await page.waitForFunction(() => window.campusQA)
  for (const key of ['m', 'r', 'Enter']) await page.keyboard.press(key)
  for (const id of ['play', 'memories', 'account', 'exploreMap', 'help', 'settings', 'panel'])
    assert(await page.isHidden('#' + id), id)
  await shot('select')
  await click('#soloEdition')
  await click('#account')
  assert(await page.isHidden('#modes'))
  assert.equal(await page.locator('#credentials').count(), 0)
  await click('#guest')
  await click('#settings')
  assert.equal(await page.locator('#multiplayerField').count(), 0)
  await click('#close')
  await click('#memories')
  await click('[data-scene="4"]')
  await page.waitForSelector('#walkTools')
  await page.keyboard.down('w')
  await page.waitForSelector('#stereoTarget')
  await page.keyboard.up('w')
  await page.keyboard.press('e')
  await page.waitForSelector('#soloStereo')
  assert.equal(await page.locator('#tracks,#categories,#contribute').count(), 0)
  assert.equal((await stats()).multiplayer.status, 'offline')
  await shot('solo-stereo')
  await click('#backDorm')
  await click('#toAlbum')
  await click('#close')
  await click('#changeEdition')
  assert.deepEqual(requests, [])
  await click('#betaEdition')
  await page.fill('#betaCode', 'invalid-test-only')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#betaCode[aria-invalid=true]')
  assert.match(await page.textContent('#betaStatus'), /内测码/)
  assert(await page.isHidden('#play'))
  assert.equal(await page.locator('#credentials').count(), 0)
  await page.keyboard.press('Escape')
  await fixture.verify(page)
  await click('#dismiss')
  assert(await page.isVisible('#editionPicker'))
  assert(await page.isHidden('#play'))
  await fixture.enterGuest(page)
  await click('#settings')
  await page.waitForSelector('#multiplayerField')
  await click('#close')
  await click('#play')
  await page.waitForFunction(() => window.campusQA.stats().multiplayer.status === 'online')
  await page.keyboard.press('Escape')
  await click('#home')
  await page.waitForFunction(() => window.campusQA.stats().multiplayer.status === 'offline')
  await click('#changeEdition')
  await click('#soloEdition')
  await page.waitForTimeout(400)
  requests.length = 0
  await click('#play')
  await page.waitForTimeout(650)
  assert.equal((await stats()).multiplayer.status, 'offline')
  assert.deepEqual(requests, [])
  await page.reload()
  await fixture.enterGuest(page)
  // Simulate invalidation on restart, including the cross-origin response.
  await page.route(base + '/presence', (r) =>
    r.fulfill({
      status: 403,
      headers: { 'Access-Control-Allow-Origin': origin },
      json: { reason: 'beta', error: '验证已过期' },
    })
  )
  await click('#play')
  await page.waitForFunction(() => window.campusQA.stats().edition === 'solo')
  assert.equal(await page.isVisible('#presenceStatus'), false)
  assert.match(await page.textContent('#msg'), /内测验证/)
  assert.deepEqual(errors, [])
  console.log('首屏快捷键、单机零 API 请求、音响隔离、错码、取消、重验、版本切换和失效处理通过')
} finally {
  await browser?.close()
  await web?.close()
  service.close()
  db.close()
}
