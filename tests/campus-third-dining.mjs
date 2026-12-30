// First-person route, using the public map and WASD without QA teleportation.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const layout = JSON.parse(readFileSync('data/campus_layout.json'))
const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:5173/')
url.searchParams.set('qa', '1')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const page = await browser.newPage({ viewport: { width: 1200, height: 728 } })
const key = page.keyboard
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
})
const state = () => page.evaluate(() => window.campusQA.stats())
async function shot(name) {
  await page.waitForFunction(() => window.campusQA.stats().pending === 0)
  await page.waitForTimeout(220)
  await page.screenshot({ path: 'test-results/third-dining-' + name + '.jpg', quality: 91 })
}
async function visit(id) {
  const index = layout.places.findIndex((p) => p.id === id)
  const { x, z } = layout.places[index]
  await key.press('m')
  await page.click('.dest [data-place="' + index + '"]')
  await page.waitForFunction(() => window.campusQA.stats().mode === 'play')
  const s = await state()
  assert.ok(Math.hypot(x - s.x, z - s.z) < 0.1 && !s.third, id)
}

async function walk(axis, goal, y) {
  for (let i = 0; i < 3; i++) {
    const s = await state()
    const delta = goal - s[axis]
    if (Math.abs(delta) < 0.14) break
    const dir = Math.sign(delta)
    const forward = axis === 'x' ? -Math.sin(s.yaw) : -Math.cos(s.yaw)
    const right = axis === 'x' ? Math.cos(s.yaw) : -Math.sin(s.yaw)
    const button = Math.abs(forward) > 0.99 ? (forward * dir > 0 ? 'w' : 's') : right * dir > 0 ? 'd' : 'a'
    await key.down(button)
    try {
      await page.waitForFunction(
        ([axis, target, dir]) => dir * (window.campusQA.stats()[axis] - target) >= 0,
        [axis, goal - dir * Math.min(0.22, Math.abs(delta) / 2), dir],
        { timeout: 3500 + Math.abs(delta) * 450 }
      )
    } finally {
      await key.up(button)
    }
    await page.waitForTimeout(230)
  }
  const s = await state()
  assert.ok(Math.abs(s[axis] - goal) < 0.18, axis + '=' + s[axis])
  assert.ok(Math.abs(s.y - y) < 0.025, '高度 ' + s.y)
}

try {
  mkdirSync('test-results', { recursive: true })
  await page.addInitScript(() =>
    localStorage.setItem(
      'summer-v1',
      JSON.stringify({ quality: 2, tested: true, muted: true, multiplayer: false })
    )
  )
  await page.goto(url.href)
  await page.waitForFunction(() => window.campusQA)
  await page.click('#soloEdition')
  await visit('canteen3')
  await shot('facade')
  await visit('senior3')
  await walk('z', -164.5, 0.045)
  // The open western side of the courtyard lines up with the east-facing stair.
  await walk('x', -280, 0)
  await walk('x', -293.3, 0.96)
  // Turn left under the canopy and pass through the open leaf by the green sign.
  await walk('x', -295.12, 0.96)
  await walk('z', -162.05, 0.96)
  await walk('x', -299, 0.96)
  await shot('hall')
  await walk('z', -175.4, 0.96)
  await key.press('e')
  await page.waitForFunction(() => window.campusQA.stats().boarding)
  await key.press('f')
  await page.waitForFunction(() => window.campusQA.stats().third && window.campusQA.stats().avatar)
  await shot('seat')
  await key.press('f')
  await key.press('e')
  await page.waitForFunction(() => !window.campusQA.stats().boarding)
  await walk('z', -162.05, 0.96)
  await walk('x', -295.12, 0.96)
  await walk('z', -164.5, 0.96)
  await walk('x', -292.9, 0.96)
  await walk('x', -285, 0)
  await shot('stairs')
  await walk('x', -267, 0.045)
  assert.deepEqual(errors, [])
  console.log('第三餐厅地图落点、理科楼西侧往返、台阶、餐桌与坐姿切换通过')
} catch (error) {
  const s = await state().catch(() => null)
  if (s) console.error({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, mode: s.mode, boarding: s.boarding }, errors)
  await page.screenshot({ path: 'test-results/third-dining-error.jpg' }).catch(() => {})
  throw error
} finally {
  await browser.close()
}
