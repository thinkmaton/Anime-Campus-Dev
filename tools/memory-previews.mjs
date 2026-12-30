// Generate only new thumbnails of the 3D set. Never load a personal file or photograph.
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import { mkdirSync } from 'node:fs'
mkdirSync('public/assets/views', { recursive: true })
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 700 }, reducedMotion: 'reduce' })
  await page.addInitScript(() => localStorage.setItem('summer-v1', JSON.stringify({ multiplayer: false })))
  page.on('pageerror', console.error)
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.route('**/assets/views/class14-*', (r) =>
    r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' })
  )
  await page.goto(new URL('?qa=1', process.env.CAMPUS_URL || 'http://127.0.0.1:5173/').href)
  await page.waitForFunction(() => window.campusQA)
  await page.click('#soloEdition')
  await page.click('#memories')
  const images = []
  const names = ['song', 'meal', 'square', 'meeting', 'dorm']
  const selected = names.filter((id) => process.argv.includes('--' + id))
  for (const [i, id] of names.entries()) {
    if (selected.length && !selected.includes(id)) continue
    await page.click('[data-scene="' + i + '"]')
    await page.waitForSelector('#walkTools', { timeout: 7500 })
    await page.waitForTimeout(500)
    // Walk there with normal controls and capture only the WebGL frame.
    async function key(name, condition) {
      await page.keyboard.down(name)
      await page.waitForFunction(condition, null, { timeout: 6500 })
      await page.keyboard.up(name)
      await page.waitForTimeout(160)
    }
    if (i === 0) {
      await key('ArrowRight', () => window.campusQA.stats().memory.yaw < 1.87)
      await key('w', () => window.campusQA.stats().memory.x < -1.1)
      await key('ArrowLeft', () => window.campusQA.stats().memory.yaw > 2.43)
      await page.waitForTimeout(1250)
    } else if (id === 'square') {
      await key('ArrowLeft', () => window.campusQA.stats().memory.yaw > -0.045)
      await key('d', () => window.campusQA.stats().memory.x > 7.7)
      await key('w', () => window.campusQA.stats().memory.z < 0.2)
      await key('ArrowLeft', () => window.campusQA.stats().memory.yaw > 1.53)
      await key('ArrowUp', () => window.campusQA.stats().memory.pitch > 0.04)
    } else if (id === 'meeting') {
      await key('w', () => window.campusQA.stats().memory.z > 3.04)
      await page.waitForFunction(() => window.campusQA.stats().memory.level > 0.34)
    } else if (i === 1) {
      await key('w', () => window.campusQA.stats().memory.z < 2.79)
      await key('d', () => window.campusQA.stats().memory.x > 0.93)
      await key('ArrowRight', () => window.campusQA.stats().memory.yaw < -1.06)
      await key('ArrowDown', () => window.campusQA.stats().memory.pitch < -0.65)
    }
    await page.waitForTimeout(150)
    const data = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(r))
      const can = document.createElement('canvas')
      can.width = 548
      can.height = 400
      can.getContext('2d').drawImage(document.querySelector('#world'), 0, 0, 548, 400)
      return can.toDataURL('image/webp', 0.89).split(',')[1]
    })
    const bytes = Buffer.from(data, 'base64')
    console.log(id, bytes.length, await page.evaluate(() => window.campusQA.stats().memory))
    if (bytes.length < 3500) throw Error('预览图为空')
    images.push([id, bytes])
    await page.click('#toAlbum')
  }
  for (const [id, bytes] of images) writeFileSync('public/assets/views/class14-' + id + '.webp', bytes)
} finally {
  await browser.close()
}
