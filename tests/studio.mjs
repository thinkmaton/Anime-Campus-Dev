// Exercise the actual multi-page build at a nested static URL.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const live = process.env.CAMPUS_URL
const base = '/Anime-Campus/'
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  ...(live && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
})
let server
try {
  if (!live) {
    server = await preview({
      configFile: false,
      base,
      preview: { port: 0, host: '127.0.0.1' },
      logLevel: 'error',
    })
  }
  const root = new URL(live || 'http://127.0.0.1:' + server.httpServer.address().port + base)
  const url = new URL('teacher.html', root)
  const library = new URL('assets/actors/teacher-library.glb', root)
  const errors = []
  mkdirSync('test-results', { recursive: true })
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1360, height: 820 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    })
    const type = mobile ? 'mobile' : 'desktop'
    let fetched = 0
    page.setDefaultTimeout(live ? 180000 : 18000)
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push([r.url(), r.status()])
    })
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 180))
    })
    page.on('request', (r) => {
      if (r.url() === library.href) fetched++
      if (/test-results|__class14|references|meeting\.glb/.test(r.url())) errors.push(r.url())
    })
    const press = (selector) => (mobile ? page.tap(selector) : page.click(selector))
    const shot = (id) =>
      page.screenshot({
        path: 'test-results/' + (live ? 'online-' : '') + 'studio-' + type + '-' + id + '.jpg',
        quality: 92,
        scale: 'css',
      })
    async function visibleControls() {
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('#lettering button, #tier, header a')]
          .filter((b) => {
            const r = b.getBoundingClientRect()
            return (
              !r.width ||
              !r.height ||
              r.left < 0 ||
              r.top < 0 ||
              r.right > innerWidth + 1 ||
              r.bottom > innerHeight + 1 ||
              !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            )
          })
          .map((b) => b.id || b.textContent)
      )
      assert.deepEqual(bad, [])
    }
    await page.goto(url.href + (mobile ? '?quality=auto&look=jacket' : ''), { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.atelier?.model && document.querySelector('#status').hidden)
    assert.equal(await page.evaluate(() => window.atelier.mode), mobile ? 'auto' : 'original')
    assert.equal(fetched, mobile ? 1 : 0)
    await visibleControls()
    await shot('start')
    await press('[data-pose="face"]')
    await press('[data-angle="-32"]')
    await press('[data-mode="game"]')
    await page.waitForFunction(() => window.atelier.mode === 'auto')
    assert.equal(fetched, 1)
    for (const look of ['blouse', 'jacket', 'red']) {
      await press('[data-look="' + look + '"]')
      let previous = Infinity
      for (let level = 0; level < 4; level++) {
        await page.selectOption('#tier', String(level))
        await page.waitForFunction((k) => window.atelier.level === k, level)
        const state = await page.evaluate((outfit) => {
          const { model, renderer } = window.atelier
          let triangles = 0,
            visible = false
          model.traverseVisible((m) => {
            if (!m.isMesh) return
            triangles += m.geometry.index.count / 3
            if (m.name === outfit) visible = true
          })
          return { triangles, visible, error: renderer.getContext().getError() }
        }, look)
        assert.ok(
          state.visible &&
            state.triangles <= [25000, 8000, 2500, 800][level] &&
            state.triangles > 0 &&
            state.triangles < previous
        )
        assert.equal(state.error, 0)
        previous = state.triangles
      }
    }
    await press('[data-mode="original"]')
    assert.equal(await page.evaluate(() => window.atelier.model.name), 'T01_red')
    await press('[data-pose="full"]')
    await press('[data-angle="0"]')
    await press('#backdrop')
    assert.equal(await page.locator('#backdrop').getAttribute('aria-pressed'), 'true')
    await shot('red')
    await press('#spin')
    assert.equal(await page.locator('#spin').getAttribute('aria-pressed'), 'true')
    await press('[data-angle="-90"]')
    assert.equal(await page.locator('#spin').getAttribute('aria-pressed'), 'false')
    if (mobile) {
      await page.setViewportSize({ width: 844, height: 390 })
      await visibleControls()
      await shot('landscape')
    }
    await press('header a')
    await page.waitForSelector('#soloEdition:enabled')
    assert.ok(await page.isHidden('#play'))
    assert.equal(page.url(), new URL('index.html', root).href)
    assert.equal(fetched, 1)
    await page.close()
    console.log(type, '3 outfits x 4 tiers, original, controls and campus link OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
