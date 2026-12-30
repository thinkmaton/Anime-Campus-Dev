// Independent desktop and mobile touch runs. No online account or API needed.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const site = process.env.CAMPUS_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL(process.env.CAMPUS_URL || 'http://127.0.0.1:' + site.httpServer.address().port + '/')
url.searchParams.set('qa', '1')
const layout = JSON.parse(readFileSync('data/campus_layout.json'))
const index = layout.places.findIndex((p) => p.id === 'bridge')
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const errors = []
mkdirSync('test-results', { recursive: true })
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1260, height: 730 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.addInitScript(() =>
      localStorage.setItem('summer-v1', JSON.stringify({ tested: true, quality: 2, muted: true }))
    )
    const click = (s) => (mobile ? page.tap(s) : page.click(s))
    const shot = (id) =>
      page.screenshot({
        path: 'test-results/waterfowl-' + id + (mobile ? '-phone' : '') + '.jpg',
        quality: 94,
      })
    const read = () => page.evaluate(() => window.campusQA.stats().waterfowl)
    await page.goto(url.href)
    await click('#soloEdition')
    await click('#play')
    assert.equal((await read()).visible, false)
    if (mobile) await click('#map')
    else await page.keyboard.press('m')
    await click('.dest [data-place="' + index + '"]')
    await page.waitForFunction(
      () => !window.campusQA.stats().pending && window.campusQA.stats().waterfowl.visible
    )
    await page.waitForSelector('#action')
    assert.match(await page.textContent('#action'), /投喂水鸟/)
    await shot('arrive')
    if (!mobile) {
      await page.keyboard.down('w')
      await page.waitForFunction(() => window.campusQA.stats().z > 127.1)
      await page.keyboard.up('w')
    }
    for (let i = 1; i <= 2; i++) {
      if (mobile) await click(i === 1 ? '#action' : '#hand')
      else await page.keyboard.press('e')
      await page.waitForFunction(() => window.campusQA.stats().waterfowl.grains > 0)
      await page.waitForFunction(
        (n) => window.campusQA.stats().waterfowl.birds.some((b) => b.pecks > n),
        4 * (i - 1)
      )
      const middle = await read()
      assert(middle.feeding && middle.grains > 0)
      if (i === 1) await shot('bite')
      await page.waitForFunction(() => !window.campusQA.stats().waterfowl.feeding)
      const final = await read()
      assert.equal(final.grains, 0)
      assert.deepEqual(
        final.birds.map((b) => b.pecks),
        [4 * i, 4 * i]
      )
      await page.waitForSelector('#action')
    }
    await page.waitForFunction(() => window.campusQA.stats().waterfowl.birds.some((b) => b.state === 'walk'))
    await shot('roam')
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('状元桥黑白水鸟在桌面键盘和模拟触控下均完成两次投喂，并恢复漫游')
} finally {
  await browser.close()
  await site?.close()
}
