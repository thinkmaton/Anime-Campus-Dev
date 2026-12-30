// Nearby seats and diagonal views can cost more than the album entrances.
// Only this temporary Vite server supplies the classroom-relative camera hook.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const out = 'test-results/student-views'
mkdirSync(out, { recursive: true })
// id, x, z, yaw, pitch, crouched. Positions in metres, angles in radians.
const views = [
  [
    ['boys', -3.13, 3.03, 0, -0.058, true],
    ['desk', 1.01, 3, 0, -0.055, true],
    ['side', 2.03, 2.55, 0.9, -0.05, true],
    ['portrait', 0.74, 2.89, 0.045, -0.025, true],
    ['front', 0, 3.51, 0, -0.32],
  ],
  [
    ['aisle', -0.05, 0.35, 1.57, -0.3],
    ['row', -0.7, 2.73, 1.065, -0.44],
    ['dishes', 1.05, 2.65, -1.06, -0.6],
    ['serving', 2.84, 3.49, 0.41, -0.34],
    ['bowl', 2.84, 3.49, 0.41, -0.33],
    ['corner', -3.12, 3.53, -0.76, -0.28],
  ],
  [
    ['leader', -0.03, 3.85, 0, -0.3],
    ['polo', -4.19, 4.43, 0, -0.22],
    ['centre', 2.18, 4.06, 0.15, -0.345],
    ['west', -5.61, 3.23, -0.965, -0.43],
    ['east', 4.96, 3.69, 0.77, -0.27],
    ['warmup', 1.61, 3.68, 0.05, -0.4],
    ['plaza', 0.56, 4.61, -0.24, -0.23],
  ],
  [
    ['meeting-speaker', -1.45, 3.48, 2.92, -0.182],
    ['meeting-aisle', -2.14, 1.62, -3.123, -0.137],
    ['meeting-rear', 0, -3.99, 3.1, -0.073],
    ['meeting-board', 0, -0.3, 2.84, -0.105],
    ['meeting-pupils', 1.05, 3.03, 0, -0.07, true],
    ['meeting-door', -4.14, 4.4, -1.15, -0.14],
  ],
]
const server = await createServer({
  logLevel: 'error',
  cacheDir: out + '/vite',
  server: { host: '127.0.0.1', port: 0, watch: null },
  plugins: [
    {
      name: 'classroom-observer',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/memories/player.ts')) return
        const marker = '  function move('
        assert.ok(code.includes(marker))
        return {
          code: code.replace(
            marker,
            `
        window.studentView = ([x,z,yaw,pitch,low]) => {
          const zone=site()
          const pos=zone.world(x,z)
          player.teleport(pos.x,pos.z,pos.y)
          input.look(zone.angle+yaw,pitch)
          eye=low?1.075:1.61
          crouch(Boolean(low))
        }
      ` + marker
          ),
          map: null,
        }
      },
    },
  ],
})
let browser
try {
  await server.listen()
  const url = server.resolvedUrls.local[0]
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  )
  const viewport = { width: 844, height: 390 }
  const errors = []
  const report = { browser: browser.version(), viewport, deviceScaleFactor: 2, samples: 12, rows: [], errors }
  for (const quality of [1, 0]) {
    const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.addInitScript(
      (quality) => localStorage.setItem('summer-v1', JSON.stringify({ quality, tested: true })),
      quality
    )
    await page.goto(url + '?qa=1')
    await page.waitForFunction(() => window.campusQA && window.studentView)
    await page.tap('#soloEdition')
    await page.tap('#memories')
    for (const [i, group] of views.entries()) {
      await page.tap('[data-scene="' + i + '"]')
      await page.waitForSelector('#walkTools')
      await page.waitForFunction(() => window.campusQA.stats().memory?.playing)
      for (const [name, ...pose] of group) {
        await page.evaluate((p) => window.studentView(p), pose)
        await page.waitForTimeout(290)
        await page.waitForFunction(() => window.campusQA.stats().pending === 0)
        const stats = await page.evaluate(async (n) => {
          let calls = 0,
            triangles = 0
          for (let frame = 0; frame < n; frame++) {
            await new Promise((r) => requestAnimationFrame(r))
            const cur = window.campusQA.stats()
            if (!cur.memory?.playing) throw Error('Activity ended')
            calls = Math.max(calls, cur.calls)
            triangles = Math.max(triangles, cur.triangles)
          }
          const { x, z, entry } = window.campusQA.stats().memory
          return { entry, x, z, calls, triangles }
        }, report.samples)
        assert.equal(stats.entry, ['song', 'meal', 'square', 'meeting'][i])
        report.rows.push({ quality, name, ...stats })
        await page.screenshot({ path: out + '/' + quality + '-' + name + '.jpg', quality: 92 })
      }
      await page.tap('#toAlbum')
    }
    await page.close()
  }
  console.table(report.rows, ['quality', 'entry', 'name', 'calls', 'triangles'])
  writeFileSync('test-results/student-views.json', JSON.stringify(report, null, 2) + '\n')
  assert.deepEqual(errors, [])
  for (const row of report.rows) assert.ok(row.calls <= 100 && row.triangles <= 200000, JSON.stringify(row))
} finally {
  await browser?.close()
  await server.close()
}
