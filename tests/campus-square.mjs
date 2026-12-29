import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const layout = JSON.parse(readFileSync('data/campus_layout.json', 'utf8'))
const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:5173/')
url.searchParams.set('qa', '1')
const b = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const p = await b.newPage({ viewport: { width: 1360, height: 800 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
})
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
p.setDefaultTimeout(8500)
mkdirSync('test-results', { recursive: true })
const read = () => p.evaluate(() => window.campusQA.stats())
const shot = async (id) => {
  await p.waitForTimeout(220)
  await p.screenshot({ path: 'test-results/link-' + id + '.jpg', quality: 92 })
}
async function go(key, axis, t) {
  const sign = ['d', 's'].includes(key) ? 1 : -1
  await p.keyboard.down(key)
  try {
    await p.waitForFunction(
      ([axis, t, dir]) => (window.campusQA.stats()[axis] - t) * dir > -0.16,
      [axis, t, sign]
    )
  } finally {
    await p.keyboard.up(key)
  }
  await p.waitForTimeout(220)
  const state = await read()
  assert.equal(state.mode, 'play')
  assert.ok(Math.abs(state[axis] - t) < 0.22)
}
async function mapTo(id) {
  const i = layout.places.findIndex((x) => x.id === id)
  await p.keyboard.press('m')
  await p.waitForSelector('#panel.map')
  if (id === 'class14') await shot('map')
  await p.click('.dest [data-place="' + i + '"]')
  await p.waitForFunction(() => window.campusQA.stats().pending === 0)
  await p.waitForTimeout(180)
}
try {
  await p.goto(url.href)
  await p.waitForFunction(() => window.campusQA)
  assert.ok(!(await read()).events.plaza)
  // One initial position on the road south of the square. Walk into the
  // exercise area, around the group, then through the actual dining hall.
  await p.evaluate(() => window.campusQA.visit(-117, -145, 0, 0.05, 0))
  await go('w', 'z', -160)
  const at = await read()
  assert.ok(at.events.plaza && at.events.npcs > 25 && !at.memory)
  await shot('square-approach')
  await go('d', 'x', -108.75)
  await go('w', 'z', -181)
  await go('a', 'x', -117)
  await shot('canteen')
  await go('w', 'z', -195)
  assert.ok(Math.abs((await read()).y - 0.48) < 0.01)
  await shot('dining')
  await go('s', 'z', -180)
  assert.equal((await read()).y, 0)
  await mapTo('class14')
  const hall = await read()
  assert.ok(!hall.events.plaza && hall.events.npcs === 0 && hall.events.class14)
  assert.ok(Math.abs(hall.y - 4.245) < 0.01)
  await p.keyboard.down('w')
  await p.waitForFunction(() => window.campusQA.stats().mode === 'classChoice')
  await p.keyboard.up('w')
  await p.click('#close')
  await mapTo('zhesheng-square')
  assert.ok((await read()).events.npcs > 25)
  await shot('square-map')
  await p.keyboard.press('r')
  await p.click('[data-scene="2"]')
  await p.waitForSelector('#walkTools')
  const start = await read()
  assert.equal(start.mode, 'memory')
  assert.ok(start.events.npcs > 25 && start.z < -155)
  await p.keyboard.down('s')
  await p.waitForFunction(() => window.campusQA.stats().mode === 'play')
  await p.keyboard.up('s')
  const end = await read()
  assert.ok(end.x > -94 || end.z > -153)
  assert.ok(end.z < -130)
  assert.deepEqual(errors, [])
  console.log('Plaza, dining hall, map, second-floor trigger and walking out of the album passed.')
} catch (e) {
  console.error(await read().catch(() => null), errors)
  await shot('square-failure').catch(() => {})
  throw e
} finally {
  await b.close()
}
