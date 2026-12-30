import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const layout = JSON.parse(readFileSync('data/campus_layout.json', 'utf8'))
const square = JSON.parse(readFileSync('data/zhesheng.json', 'utf8'))
const dining = JSON.parse(readFileSync('data/buildings.json', 'utf8')).find((b) => b.id === square.building)
assert.equal(dining.rotation, 0)
assert.equal(square.rotation, 90)
const cx = dining.position[0] + square.offset[0]
const cz = dining.position[2] + square.offset[2]
const eastEdge = cx + square.size[1] / 2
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
async function go(key, axis, t, mode = 'play') {
  const sign = ['d', 's'].includes(key) ? 1 : -1
  await p.keyboard.down(key)
  try {
    await p.waitForFunction(
      ([axis, t, dir]) => (window.campusQA.stats()[axis] - t) * dir > -0.16,
      [axis, t, sign],
      { timeout: 12000 }
    )
  } finally {
    await p.keyboard.up(key)
  }
  await p.waitForTimeout(220)
  const state = await read()
  assert.equal(state.mode, mode)
  assert.ok(Math.abs(state[axis] - t) < 0.22, '未抵达 ' + axis + '=' + t + '，当前位置 ' + state[axis])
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
  // The default development server may have no account backend.
  if (!process.env.CAMPUS_URL)
    await p.addInitScript(() => localStorage.setItem('summer-v1', JSON.stringify({ multiplayer: false })))
  await p.goto(url.href)
  await p.waitForFunction(() => window.campusQA)
  await p.click('#soloEdition')
  assert.ok(!(await read()).events.plaza)
  // Start outside the eastern edge. The senior building now closes the
  // southern approach, so enter between the wall and the exercise group.
  await p.evaluate(([x, z]) => window.campusQA.visit(x, z, 0, 0.05, 0), [eastEdge + 1, cz + 10])
  await go('a', 'x', cx + 11)
  const at = await read()
  assert.ok(at.events.plaza && at.events.npcs > 25 && !at.memory)
  await shot('square-approach')
  // Walk behind the wall and emerge at the far end, then cross its front.
  await go('s', 'z', cz + 16.6)
  await go('a', 'x', cx)
  await go('a', 'x', cx - 11)
  await go('w', 'z', cz + 10)
  await go('d', 'x', cx + 8)
  await go('w', 'z', cz - 9.5)
  await go('a', 'x', cx)
  await shot('canteen')
  await go('w', 'z', dining.position[2] + 8)
  assert.ok(Math.abs((await read()).y - 0.48) < 0.01)
  await shot('dining')
  await go('s', 'z', cz - 8.5)
  assert.equal((await read()).y, 0)
  await p.keyboard.down('ArrowLeft')
  await p.waitForFunction(() => window.campusQA.stats().yaw > Math.PI - 0.03)
  await p.keyboard.up('ArrowLeft')
  await shot('square-motto')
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
  const landing = layout.places.find((place) => place.id === 'zhesheng-square')
  assert.ok(start.events.npcs > 25 && Math.hypot(start.x - landing.x, start.z - landing.z) < 0.1)
  // Face north to line up with the open east-west aisle before walking out.
  await p.keyboard.down('ArrowRight')
  await p.waitForFunction(() => window.campusQA.stats().yaw < 0.025)
  await p.keyboard.up('ArrowRight')
  await go('s', 'z', cz + 10, 'memory')
  await p.keyboard.down('d')
  await p.waitForFunction(() => window.campusQA.stats().mode === 'play')
  await p.keyboard.up('d')
  const end = await read()
  assert.ok(end.x > eastEdge && end.x < eastEdge + 1)
  assert.ok(Math.abs(end.z - (cz + 10)) < 3)
  assert.deepEqual(errors, [])
  console.log('Plaza, dining hall, map, second-floor trigger and walking out of the album passed.')
} catch (e) {
  console.error(await read().catch(() => null), errors)
  await shot('square-failure').catch(() => {})
  throw e
} finally {
  await b.close()
}
