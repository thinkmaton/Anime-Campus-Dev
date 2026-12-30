// Real keyboard walk from the campus exterior. Programmatic positioning is
// used only once, outside the building. Override the host with CAMPUS_URL.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const room = read('data/class14.json')
const buildings = read('data/buildings.json')
const host = buildings.find((b) => b.id === room.campus.building)
const [x0, y0, z0] = host.position
// Independent expected positions for the north wing, facing east.
assert.equal(host.rotation, 0)
assert.equal(room.campus.rotation, 90)
const cx = x0 + room.campus.offset[0],
  cz = z0 + room.campus.offset[2]
const stairs = read('public/assets/models/' + host.id + '.json').ramps[0]
const stairX = x0 + stairs.x,
  stairY = y0 + stairs.from
const gallery = z0 - host.width / 2 + host.academy.rearDepth + 1.29
const [rear, front] = room.campus.doorZ.map((z) => ({ x: cx + z, z: cz + room.width / 2 }))
const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:5173/')
url.searchParams.set('qa', '1')
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const page = await browser.newPage({ viewport: { width: 1360, height: 800 } })
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('response', (res) => {
  if (res.status() >= 400) errors.push(res.url() + ' ' + res.status())
})
const readState = () => page.evaluate(() => window.campusQA.stats())
async function shot(id) {
  await page.waitForTimeout(145)
  await page.screenshot({ path: 'test-results/link-' + id + '.jpg', quality: 92 })
}
async function hold(key, condition, arg) {
  await page.keyboard.down(key)
  try {
    await page.waitForFunction(condition, arg)
  } finally {
    await page.keyboard.up(key)
  }
  await page.waitForTimeout(245)
}
// Release shortly ahead of the target to allow for acceleration and braking.
// When walking through the narrow front aisle, retry a missed step at low FPS.
async function walk(axis, target) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const s = await readState()
    const dir = Math.sign(target - s[axis])
    if (Math.abs(target - s[axis]) < 0.105) break
    assert.ok(Math.abs(s.yaw) < 0.005, '通道行走时应朝北')
    const key = axis === 'x' ? (dir < 0 ? 'a' : 'd') : dir < 0 ? 'w' : 's'
    const stride = s.mode === 'memory' ? 0.11 : 0.218
    const stop = target - dir * Math.min(stride, Math.abs(target - s[axis]) * 0.7)
    await hold(key, ([axis, dir, stop]) => (window.campusQA.stats()[axis] - stop) * dir >= 0, [
      axis,
      dir,
      stop,
    ])
  }
  const s = await readState()
  assert.ok(
    Math.abs(target - s[axis]) < 0.16,
    '未抵达 ' + axis + '=' + target + '，当前位置 ' + [s.x, s.y, s.z].join(', ')
  )
}
async function enter(door) {
  await walk('x', door.x)
  await hold('w', () => window.campusQA.stats().mode === 'classChoice')
  await page.waitForSelector('#panel.classChoice')
  await page.waitForFunction(() =>
    [...document.querySelectorAll('#prints img')].every((i) => i.naturalWidth > 0)
  )
  assert.deepEqual(
    await page.locator('#panel [data-scene]').evaluateAll((els) => els.map((el) => el.dataset.scene)),
    ['0', '1', '3']
  )
  const s = await readState()
  assert.ok(Math.abs(s.y - stairY) < 0.001 && Math.abs(s.x - door.x) < 0.16 && s.z < door.z)
  return s
}
function samePlace(start, end) {
  assert.ok(Math.hypot(start.x - end.x, start.z - end.z) < 0.18, '从门口进入不应跳转到教室中央')
  assert.ok(Math.abs(end.yaw - start.yaw) < 0.005 && Math.abs(end.y - start.y) < 0.001)
}
async function choose(index, atDoor) {
  await page.click('[data-scene="' + index + '"]')
  await page.waitForFunction(() => window.campusQA.stats().memory?.ready)
  await page.waitForTimeout(180)
  const s = await readState()
  samePlace(atDoor, s)
  assert.equal(s.mode, 'memory')
  assert.equal(s.events.lesson, index === 3 ? 'meeting' : index ? 'meal' : 'song')
  assert.ok(s.events.participants > 40 && s.events.class14)
}
try {
  // Standalone route checks require only Vite. Multiplayer has its own two-client test.
  if (!process.env.CAMPUS_URL)
    await page.addInitScript(() => localStorage.setItem('summer-v1', JSON.stringify({ multiplayer: false })))
  await page.goto(url.href)
  await page.waitForFunction(() => window.campusQA)
  await page.click('#soloEdition')
  const outside = z0 + host.width / 2 + 1.8
  await page.evaluate(async ([x, z]) => window.campusQA.visit(x, z, 0, 0.04, 0), [x0, outside])
  await walk('z', gallery)
  await walk('x', stairX)
  await shot('stairs')
  await walk('z', z0 + stairs.z - stairs.d / 2 - 0.91)
  assert.ok(Math.abs((await readState()).y - stairY) < 0.001)
  await shot('landing')
  await walk('x', stairX - stairs.w)
  await walk('z', gallery)
  await walk('x', rear.x)
  await shot('door')
  const atDoor = await enter(rear)
  await shot('choice')
  await choose(0, atDoor)
  await walk('z', cz)
  await hold('ArrowRight', () => window.campusQA.stats().yaw <= -1.53)
  await shot('song')
  await page.keyboard.press('r')
  await page.waitForFunction(() => window.campusQA.stats().mode === 'classChoice')
  samePlace(atDoor, await readState())
  await choose(3, atDoor)
  assert.equal((await readState()).events.participants, 49)
  await shot('meeting')
  await page.keyboard.press('r')
  await page.waitForFunction(() => window.campusQA.stats().mode === 'classChoice')
  samePlace(atDoor, await readState())
  await choose(1, atDoor)
  await walk('z', rear.z - 0.54)
  await walk('x', cx - 3.9)
  await walk('z', cz)
  await walk('x', cx + 3.77)
  await shot('meal')
  // Pass between the guests at the table end and those beside the lectern.
  await walk('z', cz + 2.45)
  await walk('x', cx + 4)
  await walk('z', front.z - 0.54)
  await walk('x', front.x)
  await hold('s', () => window.campusQA.stats().mode === 'play')
  assert.ok((await readState()).z > front.z, '走出前门时应持续移动到走廊')
  await walk('z', gallery)
  await page.waitForFunction(() => window.campusQA.stats().events.lesson === 'quiet')
  const returned = await readState()
  assert.equal(returned.mode, 'play')
  assert.ok(!returned.memory && returned.events.participants === 0 && Math.abs(returned.y - stairY) < 0.001)
  assert.ok(Math.abs(returned.x - front.x) < 0.16, '走出前门后应留在二楼前门外')
  await shot('return')
  const firstVisit = await enter(front)
  await choose(3, firstVisit)
  await page.waitForFunction(() => window.campusQA.stats().memory?.level > 0.25)
  await hold('s', () => window.campusQA.stats().mode === 'play')
  await walk('z', gallery)
  await page.waitForFunction(() => window.campusQA.stats().events.participants === 0)
  const afterMeeting = await readState()
  assert.ok(!afterMeeting.memory && !afterMeeting.events.speaker)
  assert.equal(await page.locator('#meetingCue').count(), 0)
  assert.equal(afterMeeting.events.lesson, 'quiet')
  const atFront = await enter(front)
  await page.click('#close')
  await page.waitForTimeout(250)
  samePlace(atFront, await readState())
  // Turn west before the lectern, then cross the front of the quiet classroom.
  await walk('z', cz + 2.37)
  await walk('x', cx + 3.78)
  await walk('z', cz)
  const quiet = await readState()
  assert.ok(quiet.mode === 'play' && quiet.events.lesson === 'quiet' && quiet.events.participants === 0)
  await shot('quiet')
  await walk('z', cz + 2.37)
  await walk('x', front.x)
  await walk('z', gallery)
  await walk('x', rear.x - 1.74)
  await walk('z', rear.z + 0.81)
  await hold('ArrowRight', () => window.campusQA.stats().yaw < -1.27)
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(141)
  await page.keyboard.up('ArrowUp')
  await hold('s', (x) => window.campusQA.stats().x < x, rear.x - 2.71)
  await shot('gallery')
  assert.deepEqual(errors, [])
  console.log('Class 14 · campus walk, both doors, choice, song, meeting, meal, exit and quiet visit passed')
} catch (e) {
  console.error(await readState().catch(() => null), errors)
  await shot('failure').catch(() => {})
  throw e
} finally {
  await browser.close()
}
