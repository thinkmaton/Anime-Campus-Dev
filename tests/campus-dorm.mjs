// Walk from the campus map pin through the real stairwell, without a room teleport.
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
const data = (name) => JSON.parse(readFileSync('data/' + name + '.json'))
const b = data('buildings').find((b) => b.id === 'dorm')
const [cx, , cz] = b.position
const room = data('dorm')
const sx = (b.residence.stairBay * b.length) / b.windows.bays
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const p = await browser.newPage({ viewport: { width: 1120, height: 680 } })
p.setDefaultTimeout(9000)
const errors = []
p.on('pageerror', (error) => errors.push(error.message))
p.on('response', (res) => {
  if (res.status() >= 400) errors.push(res.url())
})
const state = () => p.evaluate(() => window.campusQA.stats())
async function shot(id) {
  await p.waitForTimeout(180)
  await p.screenshot({ path: 'test-results/remodel-' + id + '.jpg', quality: 92 })
}
async function walk(axis, offset) {
  const target = (axis === 'x' ? cx : cz) + offset
  for (let i = 0; i < 3; i++) {
    const s = await state(),
      diff = target - s[axis]
    if (Math.abs(diff) < 0.09) break
    const sign = Math.sign(diff),
      key = axis === 'x' ? (sign > 0 ? 'd' : 'a') : sign > 0 ? 's' : 'w'
    const stop = target - sign * Math.min(s.mode === 'memory' ? 0.107 : 0.215, Math.abs(diff) * 0.65)
    await p.keyboard.down(key)
    try {
      await p.waitForFunction(
        ([axis, sign, stop]) => (window.campusQA.stats()[axis] - stop) * sign >= 0,
        [axis, sign, stop]
      )
    } finally {
      await p.keyboard.up(key)
    }
    await p.waitForTimeout(210)
  }
  const s = await state()
  assert.ok(Math.abs(s[axis] - target) < 0.14, axis + '=' + target + '，实际 ' + s[axis])
}
async function cross(key, mode) {
  await p.keyboard.down(key)
  try {
    await p.waitForFunction((m) => window.campusQA.stats().mode === m, mode)
  } finally {
    await p.keyboard.up(key)
  }
  await p.waitForTimeout(180)
}
try {
  mkdirSync('test-results', { recursive: true })
  p.on('request', (r) => {
    if (new URL(r.url()).pathname === '/tracks') errors.push('单机版不应访问共享曲库')
  })
  await p.addInitScript(() =>
    localStorage.setItem(
      'summer-v1',
      JSON.stringify({ multiplayer: false, tested: true, quality: 2, muted: true })
    )
  )
  const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:5173/')
  url.searchParams.set('qa', '1')
  await p.goto(url.href)
  await p.waitForFunction(() => window.campusQA)
  await p.click('#soloEdition')
  await p.click('#exploreMap')
  const index = data('campus_layout').places.findIndex((s) => s.id === 'dorm')
  await shot('map-entry')
  await p.click('.dest [data-place="' + index + '"]')
  await p.waitForFunction(() => !window.campusQA.stats().pending)
  await shot('dorm-road')
  await walk('z', 4.95)
  await shot('stairs')
  for (let floor = 1; floor < b.residence.roomFloor; floor++) {
    await walk('x', sx - 1)
    await walk('z', -2)
    await walk('x', sx + 1)
    await walk('z', 4.95)
    assert.ok(Math.abs((await state()).y - (floor * b.floorHeight + 0.045)) < 0.01)
  }
  await walk('x', 0)
  await shot('door-open')
  const door = async () => (await state()).doors.find(([id]) => id === 'INT_door_dorm')
  assert.equal((await door())[1], true)
  await p.keyboard.press('e')
  assert.equal((await door())[1], false)
  await p.keyboard.down('w')
  await p.waitForTimeout(560)
  await p.keyboard.up('w')
  assert.equal((await state()).mode, 'play')
  await walk('z', 4.98)
  await shot('door-closed')
  await p.keyboard.press('e')
  await cross('w', 'memory')
  await p.waitForSelector('#walkTools')
  const inside = await state()
  assert.ok(inside.memory.z > 3 && inside.memory.entry === 'dorm')
  await walk('z', -0.72)
  assert.ok(await p.isVisible('#stereoTarget'))
  await p.keyboard.press('e')
  await p.waitForSelector('#soloStereo')
  assert.equal(await p.locator('#categories,#radioActions').count(), 0)
  await p.keyboard.press('Escape')
  await walk('z', -1.82)
  await walk('x', -0.91)
  await walk('z', -4.255)
  assert.ok(await p.isHidden('#stereoHint'))
  await shot('balcony')
  for (const z of [-4.255, -5.745]) {
    await walk('z', z)
    await walk('x', 1.3)
    await walk('x', -0.9)
  }
  await walk('z', -1.87)
  await walk('x', 0)
  await cross('s', 'play')
  assert.ok(Math.abs((await state()).y - room.campus.offset[1]) < 0.01)
  assert.ok(await p.isHidden('#walkTools'))
  await walk('z', 4.95)
  await walk('x', sx + 1)
  await walk('z', -2)
  await walk('x', sx - 1)
  await walk('z', 4.95)
  assert.ok(Math.abs((await state()).y - b.floorHeight - 0.045) < 0.01)
  await p.keyboard.press('m')
  await p.click('#rooms')
  await p.click('[data-room="' + data('visits').findIndex((v) => v.id === 'class14-dorm') + '"]')
  await p.waitForSelector('#walkTools')
  assert.equal((await state()).memory.entry, 'dorm')
  assert.deepEqual(errors, [])
  console.log('地图宿舍、外廊、折返梯、开关门、寝室音响、阳台双隔间、下楼和室内直达通过')
} catch (e) {
  const s = await state().catch(() => null)
  if (s) console.log({ x: s.x, y: s.y, z: s.z, mode: s.mode, yaw: s.yaw, errors })
  await shot('failure').catch(() => {})
  throw e
} finally {
  await browser.close()
}
