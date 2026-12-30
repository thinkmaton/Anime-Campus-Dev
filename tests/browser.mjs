// Real Chromium, no API stubs. Serve exactly dist/ at a repository subpath.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { extname, resolve, sep } from 'node:path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const base = '/Anime-Campus-Dev/',
  out = 'test-results'
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
}
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const file = resolve('dist', path.slice(base.length) || 'index.html')
  if (!path.startsWith(base) || !file.startsWith(resolve('dist') + sep) || !existsSync(file))
    return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
  res.end(readFileSync(file))
})
mkdirSync(out, { recursive: true })
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port + base + '?qa=1'
const errors = [],
  report = {}
let browser
try {
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  )
  report.browser = browser.version()
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1360, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
    })
    const stats = () => page.evaluate(() => window.campusQA.stats())
    const visit = async (...v) => {
      await page.evaluate((v) => window.campusQA.visit(...v), v)
      await page.waitForTimeout(280)
    }
    async function shot(name) {
      await page.waitForTimeout(200)
      await page.screenshot({ path: out + '/' + name + '.jpg', quality: 91 })
    }
    await page.goto(url)
    await page.waitForFunction(() => window.campusQA)
    const name = mobile ? 'touch' : 'desktop'
    const metrics = (report[name] = {})
    metrics.initial = await page.evaluate(() => ({
      bytes: performance
        .getEntriesByType('resource')
        .concat(performance.getEntriesByType('navigation'))
        .reduce((a, e) => a + e.encodedBodySize, 0),
      gpu: (() => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
      })(),
    }))
    assert.ok(await page.isHidden('#play'))
    await shot(name + '-editions')
    await page.click('#soloEdition')
    await shot(name + '-home')
    await page.click('#play')
    await page.waitForTimeout(3600)
    metrics.spawn = await stats()
    console.log(name, metrics.spawn)
    assert.equal(metrics.spawn.mode, 'play')
    assert.equal(await page.textContent('#viewHint'), '切至第三人称')
    if (mobile) {
      await shot('touch-landscape')
      const cdp = await page.context().newCDPSession(page)
      const touch = async (type, x, y) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y, id: 1 }] : [] })
      const rect = await page.locator('#pad').boundingBox()
      await touch('touchStart', rect.x + 56, rect.y + 56)
      await touch('touchMove', rect.x + 56, rect.y + 10)
      await page.waitForTimeout(560)
      await touch('touchEnd')
      assert.ok((await stats()).z < 19)
      await touch('touchStart', 568, 152)
      await touch('touchMove', 460, 155)
      await touch('touchEnd')
      assert.ok((await stats()).yaw > 0.15)
      await page.tap('#jump')
      await page.waitForTimeout(110)
      assert.ok((await stats()).y > 0.1)
      await page.tap('#run')
      await page.tap('#map')
      await page.tap('#fly')
      await shot('touch-air')
      await page.tap('#airNext')
      await page.tap('#airMap')
      await shot('touch-map')
      assert.ok(
        await page.evaluate(() => {
          const list = document.querySelector('.dest')
          return list.scrollHeight <= list.clientHeight + 1 && list.scrollWidth <= list.clientWidth + 1
        }),
        '横屏落点列表需要额外滚动'
      )
      await page.tap('#rooms')
      await page.waitForFunction(() =>
        [...document.querySelectorAll('.visitGrid img')].every((img) => img.naturalWidth > 0)
      )
      await shot('touch-rooms')
      await page.tap('[data-room="5"]')
      await page.waitForFunction(() => window.campusQA.stats().pending === 0)
      assert.ok(Math.abs((await stats()).z - 192.75) < 0.01)
      await page.tap('#map')
      await page.tap('.dest [data-place="29"]')
      await page.waitForFunction(() => window.campusQA.stats().pending === 0)
      assert.equal(await page.innerText('#place'), '攀岩墙')
      await shot('touch-climbing-wall')
      await page.tap('#map')
      await page.tap('.dest [data-place="3"]')
      await page.waitForTimeout(1000)
      assert.equal((await stats()).x, -184)
      assert.ok((await stats()).view.aspect > 1)
      await page.tap('#hud [data-orient]')
      await page.waitForFunction(() => window.campusQA.stats().view.aspect < 1)
      assert.equal((await stats()).view.turn, -1)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForFunction(() => !window.campusQA.stats().view.rotated)
      await shot('touch-portrait')
      await page.tap('#map')
      await page.tap('#fly')
      await shot('touch-air-portrait')
      await page.tap('#airMap')
      await page.tap('#close')
      await page.tap('#pause')
      await page.tap('#options')
      await page.tap('[data-q="0"]')
      await page.tap('#close')
      await page.tap('#continue')
      await page.waitForTimeout(1600)
      metrics.low = await stats()
      assert.equal(metrics.low.quality, 0)
    } else {
      await shot('eye')
      await page.keyboard.down('Shift')
      await page.keyboard.down('w')
      metrics.run = await page.evaluate(async () => {
        const gaps = []
        let t = performance.now(),
          prev = t,
          calls = 0,
          triangles = 0
        while (prev - t < 4200) {
          await new Promise((resolve) => requestAnimationFrame(resolve))
          const frame = window.campusQA.stats(),
            now = performance.now()
          gaps.push(now - prev)
          prev = now
          calls = Math.max(calls, frame.calls)
          triangles = Math.max(triangles, frame.triangles)
        }
        gaps.sort((a, b) => a - b)
        return {
          frames: gaps.length,
          elapsedMs: prev - t,
          fps: (gaps.length * 1000) / (prev - t),
          p95ms: gaps[Math.floor(gaps.length * 0.95)],
          maxMs: gaps.at(-1),
          calls,
          triangles,
        }
      })
      await page.keyboard.up('w')
      await page.keyboard.up('Shift')
      console.log('Gate sprint', metrics.run)
      assert.ok((await stats()).z < -1, '未穿过旧校门')
      assert.ok((await stats()).z < 19)
      await page.keyboard.press('Space')
      await page.waitForTimeout(165)
      assert.ok((await stats()).y > 0.12)
      await page.keyboard.press('f')
      await shot('third')
      assert.ok((await stats()).third)
      assert.equal(await page.textContent('#viewHint'), '切至第一人称')
      await page.keyboard.press('m')
      await shot('map')
      await page.click('#fly')
      const viewsAir = JSON.parse(readFileSync('data/lookouts.json'))
      const destinations = JSON.parse(readFileSync('data/campus_layout.json')).places
      const current = await stats()
      for (let i = 0; i < viewsAir.length; i++) {
        await page.waitForFunction(() => window.campusQA.stats().pending === 0)
        await shot('air-' + viewsAir[i].place)
        assert.equal((await stats()).mode, 'air')
        assert.equal(await page.textContent('#airTitle'), viewsAir[i].title)
        if (i + 1 < viewsAir.length) await page.click('#airNext')
      }
      await page.click('#airPrev')
      await page.keyboard.press('ArrowLeft')
      assert.equal(await page.textContent('#airTitle'), viewsAir.at(-3).title)
      await page.click('#airMap')
      assert.equal((await stats()).z, current.z)
      await page.click('#fly')
      await page.click('#land')
      await page.waitForFunction(() => window.campusQA.stats().pending === 0)
      assert.equal((await stats()).x, destinations.find((p) => p.id === viewsAir.at(-3).place).x)
      await page.keyboard.press('m')
      await page.click('.dest [data-place="1"]')
      await page.waitForTimeout(550)
      assert.equal((await stats()).x, -32)
      const views = [
        ['gate', 0, 18, 0, 0.14],
        ['front', -184, 246, 0, 0.162],
        ['side', -139, 237, 0.97, 0.14],
        ['stadium', -58, 172, Math.PI, 0.065],
        ['avenue', 0, -13, 0, 0.056],
        ['shade', -14, 15, -0.86, 0.09],
        ['entry', -32, -10, 0, 0.15],
        ['class', -32, -19.7, 0, -0.08],
        ['stairs', -23.43, -16.6, 0, 0.29],
        ['hall', 0, -57, 0, 0.18],
        ['court', -33, 80, 0.05, 0.06],
        ['bridge', -196, 126, Math.PI, 0],
        ['science', -158, 115, -0.32, 0.25],
        ['planetarium', -41, 118, 0, 0.23],
        ['terrace', 0, -20, 0, 0.14],
        ['memorial', -0.7, -46.3, -0.12, 0.31],
        ['covered', -133, 74, 1.49, 0.22],
        ['arts', -136, 152, -1.83, 0.25],
        ['pool', -244, -36, 0.42, -0.1],
        ['arch', -219.5, -87, -1.57, 0.09],
        ['plaza', -156, -8, Math.PI / 2, 0.16],
        ['science-court', -245, -160.5, 0, 0.42],
        ['exam-display', -236.7, -171, 0, 0.07],
        ['humanities-court', -248, -115, 0, 0.19],
        ['senior2-court', -184, 213, 0, 0.16],
        ['dining-entry', -253, -217, -0.485, 0.14],
        ['third-dining-porch', -289.5, -156.5, 0.82, 0.18],
        ['third-dining-door', -293.19, -164.4, 2.04, 0.1, 0.96],
        ['climbing-wall', -290, 77, -Math.PI / 2, 0.27],
        ['class-angle', -248.4, -179, -0.45, 0.06],
      ]
      metrics.views = {}
      for (const [id, ...v] of views) {
        await visit(...v)
        await shot(id)
        const { triangles, calls, loaded } = await stats()
        metrics.views[id] = { triangles, calls, loaded }
      }
      async function holdUntil(key, predicate) {
        await page.keyboard.down(key)
        try {
          await page.waitForFunction(predicate, null, { timeout: 12000 })
        } finally {
          await page.keyboard.up(key)
        }
        await page.waitForTimeout(240)
      }
      const rooms = JSON.parse(readFileSync('data/visits.json'))
      for (const [i, room] of rooms.entries()) {
        await page.keyboard.press('m')
        await page.click('#rooms')
        if (!i) {
          await page.waitForFunction(() =>
            [...document.querySelectorAll('.visitGrid img')].every((img) => img.naturalWidth > 0)
          )
          await shot('visits')
        }
        await page.click('[data-room="' + i + '"]')
        await page.waitForFunction(() => window.campusQA.stats().pending === 0)
        await shot('visit-' + room.id)
        const p = await stats()
        const [x, z, , , height] = room.arrival ?? room.view
        assert.ok(
          Math.hypot(p.x - x, p.z - z) < 0.02 && Math.abs(p.y - height) < 0.04,
          room.id + ' 落点异常 ' + JSON.stringify(p)
        )
        metrics.views['visit-' + room.id] = { triangles: p.triangles, calls: p.calls, loaded: p.loaded }
      }
      await visit(-192, -33.5, -0.44, 0.165)
      await shot('ship')
      await visit(-191.1, -37.55, 0, 0.02)
      await holdUntil('w', () => window.campusQA.stats().z < -46.55)
      await holdUntil('d', () => window.campusQA.stats().x > -187.55)
      assert.ok(Math.abs((await stats()).y - 1.56) < 0.01)
      await visit(-245, -223, 0, 0)
      await holdUntil('w', () => window.campusQA.stats().z < -231)
      assert.ok(Math.abs((await stats()).y - 0.48) < 0.01)
      await visit(-246, -236.8, 0, -0.12, 0.48)
      await page.keyboard.press('e')
      assert.ok((await stats()).boarding)
      await page.keyboard.press('e')
      assert.ok(!(await stats()).boarding)
      await visit(-245, -149, 0, 0)
      await holdUntil('w', () => window.campusQA.stats().z < -180)
      await visit(-253.2, -173.55, 0, 0.12)
      await holdUntil('w', () => window.campusQA.stats().z < -187.1)
      assert.ok(Math.abs((await stats()).y - 4.245) < 0.02)
      await visit(-231, -175.6, Math.PI, 0, 4.245)
      await holdUntil('w', () => window.campusQA.stats().z > -172.85)
      await page.keyboard.press('e')
      assert.ok((await stats()).boarding)
      await page.keyboard.press('e')
      await visit(-219, -125, -Math.PI / 2, 0)
      await holdUntil('w', () => window.campusQA.stats().x > -213)
      await visit(0, -29, 0, 0.1)
      await holdUntil('w', () => window.campusQA.stats().z < -42)
      assert.ok(Math.abs((await stats()).y - 2.4) < 0.01)
      await holdUntil('s', () => window.campusQA.stats().z > -30)
      assert.equal((await stats()).y, 0)
      await visit(-196, 127, Math.PI, 0)
      await holdUntil('w', () => window.campusQA.stats().z > 151.2)
      await holdUntil('a', () => window.campusQA.stats().x > -186)
      assert.ok(Math.abs((await stats()).y - 0.16) < 0.01)
      await visit(-130, 98, 0, 0.04)
      await holdUntil('w', () => window.campusQA.stats().z < 77)
      await visit(-32, -16.8, 0, 0)
      const key = page.keyboard
      await key.press('e')
      await page.waitForTimeout(160)
      const door = async () => (await stats()).doors.find((d) => d[0] === 'INT_door_haodong')
      assert.equal((await door())[2], 0)
      await key.down('w')
      await page.waitForTimeout(690)
      await key.up('w')
      assert.ok((await stats()).z > -18.2)
      await key.press('e')
      await page.waitForTimeout(150)
      assert.ok((await door())[2] > 1.5)
      await key.down('w')
      await page.waitForTimeout(1200)
      await key.up('w')
      assert.ok((await stats()).z < -20)
      await visit(-23.43, -16, 0, 0.16)
      await key.down('w')
      await page.waitForTimeout(3450)
      await key.up('w')
      assert.ok((await stats()).y > 4)
      await visit(-27.72, -26.9, Math.PI, -0.04, 4.245)
      await shot('gallery')
      await visit(-13, 17, 0, 0)
      await key.press('e')
      await page.waitForTimeout(120)
      assert.ok((await stats()).boarding)
      await key.press('e')
      await key.press('Escape')
      await page.waitForSelector('#options')
      await page.click('#options')
      await page.click('[data-q="0"]')
      await page.click('[data-option="birds"]')
      await page.click('#close')
      await page.click('#reset')
      await page.waitForTimeout(1400)
      metrics.low = await stats()
      assert.equal(metrics.low.quality, 0)
      await page.reload()
      await page.waitForFunction(() => window.campusQA)
      assert.equal((await stats()).quality, 0)
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('summer-v1')).birds), false)
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  report.errors = errors
  if (errors.length) console.error(errors)
  writeFileSync(out + '/browser.json', JSON.stringify(report, null, 2) + '\n')
  await browser?.close()
  server.close()
}
