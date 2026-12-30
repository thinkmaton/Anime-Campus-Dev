// Real first-person routes. Use map destinations for the public entries.
// Only the unsignposted west lakeshore needs a QA starting position.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const read = (name) => JSON.parse(readFileSync('data/' + name + '.json', 'utf8'))
const layout = read('campus_layout'),
  visits = read('visits')
const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:5173/')
url.searchParams.set('qa', '1')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const page = await browser.newPage({ viewport: { width: 1232, height: 714 } })
page.setDefaultTimeout(15000)
const errors = []
const state = () => page.evaluate(() => window.campusQA.stats())
const key = page.keyboard
let step = ''
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
})

async function settle() {
  await page.waitForFunction(
    () => window.campusQA?.stats().mode === 'play' && window.campusQA.stats().pending === 0
  )
  await page.waitForTimeout(180)
  const s = await state()
  assert.equal(s.third, false)
  assert.equal(s.multiplayer.status, 'offline')
  return s
}
async function shot(id) {
  await settle()
  await page.screenshot({ path: 'test-results/landmarks-' + id + '.jpg', quality: 91 })
}
async function destination(id, inside = false) {
  step = '地图 ' + id
  await key.press('m')
  await page.waitForSelector('#panel.map')
  if (inside) await page.click('#rooms')
  const places = inside ? visits : layout.places
  const i = places.findIndex((p) => p.id === id)
  assert.ok(i >= 0, '地图缺少 ' + id)
  const point = places[i]
  const [x, z, , , y] = inside ? (point.arrival ?? point.view) : [point.x, point.z]
  await page.click(inside ? '[data-room="' + i + '"]' : '.dest [data-place="' + i + '"]')
  const s = await settle()
  assert.ok(Math.hypot(s.x - x, s.z - z) < 0.14, id + ' 地图落点不符')
  if (y !== undefined) level(s, y)
}
function level(s, y) {
  assert.ok(Math.abs(s.y - y) < 0.04, step + ' 预期高度 ' + y + '，实际 ' + s.y)
}

// All routes are cardinal. Use the camera heading to choose WASD, including
// after getting up from a seat that turned the camera towards the stage.
async function walk(axis, target, y) {
  step = axis + '=' + target
  for (let i = 0; i < 3; i++) {
    const s = await state()
    const delta = target - s[axis],
      dir = Math.sign(delta)
    if (Math.abs(delta) < 0.12) break
    assert.equal(s.mode, 'play')
    assert.equal(s.boarding, false)
    const sin = Math.sin(s.yaw),
      cos = Math.cos(s.yaw)
    const forward = axis === 'x' ? -sin : -cos,
      right = axis === 'x' ? cos : -sin
    const button =
      dir * forward > 0.999
        ? 'w'
        : dir * forward < -0.999
          ? 's'
          : dir * right > 0.999
            ? 'd'
            : dir * right < -0.999
              ? 'a'
              : null
    assert.ok(button, '路线与相机方向不符 ' + s.yaw)
    const stop = (distance) =>
      page.waitForFunction(
        ([axis, dir, goal]) => dir * (window.campusQA.stats()[axis] - goal) >= 0,
        [axis, dir, target - dir * distance],
        { timeout: Math.max(4000, Math.abs(delta) * 290 + 2500) }
      )
    const sprint = Math.abs(delta) > 5
    if (sprint) await key.down('Shift')
    await key.down(button)
    try {
      if (sprint) {
        await stop(1.65)
        await key.up('Shift')
      }
      await stop(Math.min(0.215, Math.abs(delta) * 0.58))
    } finally {
      await key.up(button)
      if (sprint) await key.up('Shift')
    }
    await page.waitForTimeout(210)
  }
  const s = await state()
  assert.ok(Math.abs(s[axis] - target) < 0.185, step + ' 实际 ' + s[axis])
  if (y !== undefined) level(s, y)
}
async function sit(name) {
  step = name + ' 座椅'
  await page.waitForFunction(
    () => document.querySelector('#action')?.textContent.includes('坐下休息'),
    null,
    { timeout: 3000 }
  )
  const before = await state()
  await key.press('e')
  await page.waitForFunction(() => window.campusQA.stats().boarding)
  await shot(name + '-seat')
  await key.press('e')
  await page.waitForFunction(() => !window.campusQA.stats().boarding)
  const after = await state()
  assert.ok(Math.hypot(before.x - after.x, before.z - after.z) < 0.06)
}

async function scholars() {
  await destination('scholars')
  await shot('scholars-gate')
  await walk('z', 238.8, 0.326)
  await walk('z', 233.5, 0.33)
  await shot('scholars-study')
  await walk('z', 228.04, 0.33)
  await walk('x', -256.4, 0.33)
  await sit('study')
  await walk('x', -258, 0.33)
  await walk('z', 224.3)
  await shot('scholars-bridge')
  await walk('z', 215.5, 1.08)
  await walk('z', 203)
  await destination('scholars', true)
}
async function courts() {
  await destination('senior1')
  await shot('senior1-gate')
  await destination('comprehensive')
  await shot('twin-gate')
  await walk('x', -283.53, 0.51)
  await walk('x', -294, 0.045)
  await shot('comprehensive')
  await walk('z', 160, 0.045)
  await walk('z', 171, 0.045)
  await walk('x', -283.53, 0.51)
  await walk('x', -275.5)
  await walk('x', -258, 0.045)
  await shot('senior1')
  await walk('z', 160, 0.045)
  await walk('z', 149, 0.045)
  await walk('x', -275.5)
}
async function gym() {
  await destination('gym')
  await shot('gym-east')
  // Skirt the planted island before turning towards the central stair run.
  await walk('z', -11.85)
  await walk('x', -179.3)
  await walk('z', -8)
  await walk('x', -184.88, 2.232)
  await walk('x', -206, 2.232)
  await shot('gym-court')
  await walk('x', -231.2, 2.232)
  await walk('z', 0.85)
  await walk('x', -238, 3.372)
  await walk('x', -206, 2.232)
  await walk('z', 1.8)
  await walk('x', -194.75, 5.332)
  await sit('gym')
  await walk('z', -2.5)
  await walk('x', -186.9, 7.712)
  await walk('z', -8)
  await shot('gym-grandstand')
  await walk('z', -13.5)
  await walk('x', -194.75, 5.332)
  await walk('z', -17.8)
  await walk('x', -206, 2.232)
  await walk('z', -8)
  await walk('x', -179, 0.033)
  await destination('gym-interior', true)
}
async function library() {
  await destination('library')
  await shot('library-door')
  await walk('z', -86.9, 0.32)
  await walk('x', -128, 0.32)
  await shot('library-study')
  await walk('x', -122, 0.32)
  await walk('z', -99.5, 0.32)
  await shot('library-stacks')
  await walk('z', -86.9, 0.32)
  await walk('x', -119, 0.32)
  await sit('library')
  await walk('x', -122, 0.32)
  await walk('z', -77.6, 0)
  await destination('library', true)
}

async function northLake() {
  await destination('dorm')
  await walk('z', -192)
  await walk('x', -149)
  await walk('z', -215.4, 0.16)
  await shot('north-lake')
  await walk('x', -150.2, 0.16)
  await sit('north-lake')
  await walk('x', -149, 0.16)
  await walk('z', -213.1)
  await walk('x', -162)
  await walk('z', -236.45)
  await walk('x', -117)
  await shot('north-shore')
  await destination('northLake')
  await shot('lake-overlook')
}

async function pavilion() {
  const lake = layout.lakes.find((l) => l.name === '逸仙湖')
  const west = lake.x - lake.w / 2,
    z = lake.z - 2.5
  const arch = read('roads').find((r) => r.id === 'yixian-arch')
  step = '逸仙湖西岸'
  await page.evaluate((args) => window.campusQA.visit(...args), [west - 2, arch.z, -Math.PI / 2, -0.075])
  await settle()
  await walk('z', z)
  await shot('pavilion-approach')
  await walk('x', west + 2.5, 0.16)
  await walk('x', west + 9.58, 0.16)
  await sit('pavilion')
  await walk('x', west - 2)
}

try {
  mkdirSync('test-results', { recursive: true })
  await page.addInitScript(() =>
    localStorage.setItem(
      'summer-v1',
      JSON.stringify({
        multiplayer: false,
        tested: true,
        quality: 2,
        muted: true,
      })
    )
  )
  await page.route('**/*', (route) => {
    const target = new URL(route.request().url())
    if (target.origin === url.origin || ['data:', 'blob:'].includes(target.protocol)) return route.continue()
    errors.push('意外联网 ' + target.origin)
    return route.abort()
  })
  await page.goto(url.href)
  await page.waitForFunction(() => window.campusQA)
  await page.click('#soloEdition')
  const routes = { scholars, courts, gym, pavilion, library, northLake }
  const selected = process.argv.slice(2)
  for (const name of selected.length ? selected : Object.keys(routes)) {
    assert.ok(Object.hasOwn(routes, name))
    await routes[name]()
    console.log(name, '通过')
  }
  assert.deepEqual(errors, [])
} catch (e) {
  const s = await state().catch(() => null)
  console.error(step, s && { x: s.x, y: s.y, z: s.z, yaw: s.yaw, mode: s.mode, boarding: s.boarding }, errors)
  await page.screenshot({ path: 'test-results/landmarks-failure.jpg' }).catch(() => {})
  throw e
} finally {
  await browser.close()
}
