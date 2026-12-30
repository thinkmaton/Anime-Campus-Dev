import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { openDatabase } from '../server/accounts.mjs'
import { api } from '../server/api.mjs'
import { betaFixture } from './beta-browser.mjs'

// Independent guests follow the real title-page album route.
const origin = 'http://127.0.0.1:5199'
const db = openDatabase(':memory:')
const beta = betaFixture()
const backend = api(db, origin, beta.hash)
const errors = []
const stats = (page) => page.evaluate(() => window.campusQA.stats())
let web, browser

async function guest(phone = false) {
  const context = await browser.newContext({
    viewport: phone ? { width: 844, height: 390 } : { width: 1040, height: 640 },
    isMobile: phone,
    hasTouch: phone,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(18000)
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(origin + '/?qa=1')
  await page.waitForFunction(() => window.campusQA)
  await beta.enterGuest(page, phone)
  await page.click('#memories')
  await page.waitForSelector('#prints')
  return page
}

async function joined(page, room, count) {
  await page.waitForFunction(
    ([room, count]) => {
      const { memory, multiplayer: m } = window.campusQA.stats()
      return (
        memory?.ready &&
        memory.grounded &&
        m.status === 'online' &&
        m.room === room &&
        m.count === count &&
        m.peers.length === count - 1
      )
    },
    [room, count]
  )
  const state = count > 1 ? 'visible' : 'hidden'
  await page.locator('#nearestPlayer').waitFor({ state })
  await page.locator('#roomPlayers').waitFor({ state })
  // The fetch can finish between animation frames. Wait for the HUD to paint.
  await page.waitForFunction(
    (count) =>
      document.querySelector('#presenceCount').textContent === '同场 ' + count + ' 人' &&
      (count === 1 ||
        document
          .querySelector('#roomPlayers')
          .getAttribute('aria-label')
          ?.includes('其他玩家 ' + (count - 1) + ' 人')),
    count
  )
}

async function checkMap(page, id, phone) {
  const button = page.locator('#roomPlayers')
  const small = await button.boundingBox()
  assert.ok(small && small.width > 0)
  assert.equal(await button.getAttribute('aria-expanded'), 'false')
  if (phone) await button.tap()
  else await button.click()
  await page.waitForSelector('#roomPlayers[aria-expanded="true"]')
  const big = await button.boundingBox()
  const view = page.viewportSize()
  assert.ok(big.width > small.width && big.height > small.height, id + ' 小地图未展开')
  assert.ok(big.x >= 0 && big.x + big.width <= view.width && big.y + big.height <= view.height)
  const counts = await button.locator('canvas').evaluate((canvas) => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    let yellow = 0,
      mint = 0
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 240) continue
      if (pixels[i] > 230 && pixels[i + 1] > 180 && pixels[i + 2] < 150) yellow++
      if (pixels[i] < 150 && pixels[i + 1] > 215 && pixels[i + 2] > 180) mint++
    }
    return { yellow, mint }
  })
  assert.ok(counts.yellow > 30 && counts.mint > 30, id + ' 未绘制双方位置标记')
  await page.screenshot({
    path: 'test-results/memory-presence-' + id + '-map-' + (phone ? 'phone' : 'desktop') + '.jpg',
    quality: 92,
  })
  if (phone) await button.tap()
  else await page.keyboard.press('n')
  await page.waitForSelector('#roomPlayers[aria-expanded="false"]')
  assert.ok(Math.abs((await button.boundingBox()).width - small.width) < 1)
}

async function guestChoice(page, phone) {
  const click = (selector) => (phone ? page.tap(selector) : page.click(selector))
  await click('#close')
  await click('#account')
  await page.waitForSelector('#guestChoice')
  assert.equal(await page.locator('#credentials').count(), 0)
  await page.waitForFunction(() => {
    const slots = document.querySelectorAll('#guestChoice canvas')
    return (
      slots.length === 2 &&
      [...slots].every((c) => {
        const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
        for (let i = 3; i < data.length; i += 4) if (data[i] > 200) return true
        return false
      })
    )
  })
  // Offscreen render-target reuse can leave a non-empty duplicate of the
  // first portrait in the second canvas. Compare visible fabric, not DOM labels.
  const [boy, girl] = await page.locator('#guestChoice canvas').evaluateAll((slots) =>
    slots.map((c) => {
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
      let blue = 0,
        green = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 150) continue
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2]
        if (b > r + 20 && b > g + 4 && b > 140) blue++
        if (g > r + 20 && g > b + 4 && g > 70) green++
      }
      return { blue, green }
    })
  )
  await click('#guestChoice [value="female"]')
  await page.screenshot({
    path: 'test-results/memory-presence-guest-' + (phone ? 'phone' : 'desktop') + '.jpg',
    quality: 92,
  })
  assert.ok(boy.green > girl.green && girl.blue > boy.blue, '游客预览应分别展示绿纹白衫和蓝色校服')
  await click('#guest')
  await page.waitForSelector('#online', { state: 'hidden' })
  assert.equal((await stats(page)).multiplayer.gender, 'female')
}

async function synced(observer, other, pose = 'stand') {
  const {
    x,
    y,
    z,
    yaw,
    multiplayer: { self: name, gender },
  } = await stats(other)
  await observer.waitForFunction(
    ({ x, y, z, yaw, name, gender, pose }) => {
      const peer = window.campusQA.stats().multiplayer.peers.find((p) => p.name === name)
      return (
        peer?.visible &&
        peer.gender === gender &&
        peer.pose === pose &&
        Math.hypot(peer.x - x, peer.z - z, peer.y - y) < 0.055 &&
        Math.cos(peer.yaw - yaw) > 0.997
      )
    },
    { x, y, z, yaw, name, gender, pose }
  )
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const turnTo = (a, b) => {
  const angle = Math.atan2(a.x - b.x, a.z - b.z) - a.yaw
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

// Both visitors keep their original view on joining. The second turns by
// keyboard so we can check both views in the same moment, not only root.visible.
async function lookAtVisitor(page, peer) {
  const delta = turnTo(await stats(page), peer)
  if (Math.abs(delta) < 0.1) return
  const key = delta > 0 ? 'ArrowLeft' : 'ArrowRight'
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(
      ({ x, z }) => {
        const p = window.campusQA.stats()
        // At the 80 ms frame cap one arrow-key step can turn by 0.139 rad.
        // Keep the acceptance window wide enough not to skip it on a slow GPU.
        return Math.cos(Math.atan2(p.x - x, p.z - z) - p.yaw) > 0.995
      },
      { x: peer.x, z: peer.z }
    )
  } finally {
    await page.keyboard.up(key)
  }
}

async function leave(page) {
  await page.click('#toAlbum')
  await page.waitForFunction(() => {
    const s = window.campusQA.stats()
    return s.mode === 'album' && s.multiplayer.status === 'offline' && !s.multiplayer.peers.length
  })
  assert.ok(await page.isHidden('#roomPlayers'))
  assert.ok(await page.isHidden('#presenceStatus'))
}

try {
  mkdirSync('test-results', { recursive: true })
  backend.listen(8799, '127.0.0.1')
  await once(backend, 'listening')
  web = await createServer({
    cacheDir: 'node_modules/.vite-memory-presence',
    server: { port: 5199, strictPort: true, host: '127.0.0.1', watch: null, hmr: false },
    logLevel: 'error',
    define: { 'import.meta.env.VITE_CAMPUS_API': JSON.stringify('http://127.0.0.1:8799') },
  })
  await web.listen()
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  )
  const [first, second] = await Promise.all([guest(), guest(true)])
  for (const [index, id] of ['song', 'meal', 'square', 'meeting', 'dorm'].entries()) {
    const selector = '[data-scene="' + index + '"]'
    await first.click(selector)
    await joined(first, id, 1)
    const anchor = await stats(first)
    await second.click(selector)
    await Promise.all([joined(first, id, 2), joined(second, id, 2)])
    const [a, b] = await Promise.all([stats(first), stats(second)])
    assert.equal(distance(anchor, a), 0, id + ' 先到的玩家被移动')
    assert.ok(Math.cos(a.yaw - b.yaw) > 0.9999, id + ' 出生时不应强制转向')
    assert.ok(Math.abs(a.y - b.y) < 0.03, id + ' 出生点高度')
    assert.match(a.multiplayer.self, /^游客 /)
    assert.match(b.multiplayer.self, /^游客 /)
    assert.notEqual(a.multiplayer.self, b.multiplayer.self)
    assert.ok(
      distance(a, b) > 1.5,
      id + ' 出生点重叠 ' + JSON.stringify([a.memory.x, a.memory.z, b.memory.x, b.memory.z])
    )
    assert.ok(Math.abs(turnTo(a, b)) < 0.7, id + ' 新玩家不在第一位视野内')
    await lookAtVisitor(second, a)
    await Promise.all([synced(first, second), synced(second, first)])
    assert.ok(Math.abs(turnTo(await stats(second), a)) < 0.2)
    await Promise.all(
      [first, second].map((page, i) =>
        page.screenshot({
          path: 'test-results/memory-presence-' + id + '-' + (i + 1) + '.jpg',
          quality: 92,
        })
      )
    )
    await Promise.all([checkMap(first, id, false), checkMap(second, id, true)])
    if (id === 'square') {
      // Verify a second free slot, including a different guest uniform.
      const third = await guest()
      await guestChoice(third, false)
      await third.reload()
      await third.waitForFunction(() => window.campusQA)
      await beta.enterGuest(third)
      assert.equal((await stats(third)).multiplayer.gender, 'female')
      await third.click('#memories')
      await third.click(selector)
      const players = [first, second, third]
      await Promise.all(players.map((p) => joined(p, id, 3)))
      const c = await stats(third)
      assert.ok(distance(c, a) > 0.8 && distance(c, b) > 0.8)
      await Promise.all(
        players.flatMap((p) => players.filter((other) => p !== other).map((other) => synced(p, other)))
      )
      await leave(third)
      await third.context().close()
      await Promise.all([joined(first, id, 2), joined(second, id, 2)])
      console.log('广场三位游客、不同校服和离场清理通过')
    }
    if (id === 'song') {
      await first.click('#memoryMap')
      await first.waitForSelector('#panel.map')
      await first.waitForSelector('#roomPlayers', { state: 'hidden' })
      await first.click('#close')
      await joined(first, id, 2)
    }
    await first.keyboard.press('c')
    await synced(second, first, 'crouch')
    await first.keyboard.press('c')
    await synced(second, first)
    await second.keyboard.down('w')
    try {
      await second.waitForFunction(
        ({ x, z }) => {
          const p = window.campusQA.stats()
          return Math.hypot(p.x - x, p.z - z) > 0.19
        },
        { x: b.x, z: b.z },
        { timeout: 3500 }
      )
    } finally {
      await second.keyboard.up('w')
    }
    await second.waitForTimeout(300)
    await synced(first, second)
    await second.keyboard.press('Home')
    await second.waitForFunction(
      ({ x, z }) => {
        const p = window.campusQA.stats()
        return Math.hypot(p.x - x, p.z - z) < 0.04
      },
      { x: b.x, z: b.z },
      { timeout: 3500 }
    )
    await synced(first, second)
    assert.equal((await stats(second)).multiplayer.self, b.multiplayer.self)
    await leave(second)
    await joined(first, id, 1)
    assert.equal((await stats(first)).multiplayer.self, a.multiplayer.self)
    await leave(first)
    console.log(
      id,
      '出生间距',
      distance(a, b).toFixed(2),
      '米，互见、地图人数与展开、转向、蹲下、行走、回位和离开通过'
    )
  }
  await Promise.all([guestChoice(first, false), guestChoice(second, true)])
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  await web?.close()
  backend.close()
  db.close()
}
